# Design

## Context

See `proposal.md` for motivation. Constraints from `prd-v001.md`: static ES2020 modules, Phaser 4.x from CDN owning the full window, no build step, no DOM controls, `Graphics` rendering only, framework-independent engine, single RNG, defaults 100x70 grid, 30% fish, 5% sharks, `fishBreedTime=3`, `sharkBreedTime=25`, `initialSharkEnergy=5`, `sharkEnergyGain=3`, `sharkEnergyCostPerChronon=1`, speeds 1/5/10/30/60 with default 10x. Existing reusable assets: `src/ui/PhaserButton.js` and `assets/icon.svg|icon-192.png|icon-512.png`. Requirement numbers below refer to `specs/wator-simulation/spec.md` (R1-R21), which trace to PRD AC 1-61.

## Goals / Non-Goals

**Goals:**

- Object-oriented engine: `Entity` base class with `Fish`/`Shark` subclasses deciding their own chronon action (R10, R11).
- Correct Wa-Tor chronon semantics: shuffled turn order, newborn exclusion, dead/eaten skip, shark energy-first rule, breeding reset/aging rules (R6-R9).
- Phaser-native presentation reusing `PhaserButton` unchanged: world, stats, controls, history chart, responsive layout (R13-R19).
- Programmer-editable constants centralized in `src/config.js` (R20).

**Non-Goals:**

- No user-facing parameter controls, seeded RNG, tests, TypeScript, DOM overlays, keyboard shortcuts, editing, sprites, or chart labels (PRD Non-Goals).
- No changes to `PhaserButton.js` behavior; it is consumed as-is.

## Decisions

### D1: Module layout (R1, R2, R3, R20)

`index.html` loads Phaser 4.1.0 from jsDelivr CDN then `src/main.js` as `type="module"`. `src/config.js` exports a frozen `CONFIG` object. Engine lives in `src/simulation/` (`WatorSimulation.js`, `Entity.js`, `Fish.js`, `Shark.js`, `RandomSource.js`); scenes in `src/scenes/` (`BootScene.js`, `SimulationScene.js`); UI helpers may live in `src/ui/` alongside the existing `PhaserButton.js`. Alternative considered: single-file app — rejected because R3 requires a Phaser-free engine boundary and R20 requires centralized constants.

### D2: Entity hierarchy and polymorphic action (R10, R11)

`Entity` holds `id`, `position` (flat grid index, R10), `breedAge`, and shared helpers `isBreedingReady(breedTime)` and neighbor queries delegated to the world. `Fish extends Entity` and `Shark extends Entity` (shark adds `energy`) each implement `act(world)`. `WatorSimulation.step()` snapshots IDs, shuffles via the single RNG, then calls `entity.act(this)` for each surviving entity. Alternative considered: type-switch in the simulation — rejected; R11 requires each class to decide its own action.

```mermaid
classDiagram
    class Entity {
        +id : number
        +position : number
        +breedAge : number
        +isBreedingReady(breedTime) boolean
        +act(world) void
    }
    class Fish {
        +act(world) void
    }
    class Shark {
        +energy : number
        +act(world) void
    }
    class WatorSimulation {
        -grid : Array~number~
        -entities : Map~number, Entity~
        -rng : RandomSource
        -config : Object
        +step() void
        +reset() void
        +neighbors(index) number[]
        +moveEntity(entity, targetIndex) void
        +removeEntity(entity) void
        +spawnAt(cls, index) Entity
    }
    class RandomSource {
        +next() number
        +pick(array) any
        +shuffle(array) void
    }
    class SimulationScene {
        +create() void
        +update(time, delta) void
        +layout() void
        +renderWorld() void
        +renderChart() void
    }
    class PhaserButton {
        +setEnabled(value) void
        +setSelected(value) void
        +setLabel(label) void
        +setPosition(x, y) void
        +setSize(w, h) void
    }
    Entity <|-- Fish
    Entity <|-- Shark
    WatorSimulation --> Entity : owns via Map
    WatorSimulation --> RandomSource : single RNG, R12
    SimulationScene --> WatorSimulation : step/reset/read state, R3
    SimulationScene --> PhaserButton : controls, R14-R16
```

### D3: Storage invariant (R10)

Flat `grid` array of length `width*height`; each slot holds an entity ID or `EMPTY = -1`. `entities` is `Map<id, Entity>`. Invariant: `grid[entity.position] === entity.id` for every live entity, and every non-empty slot resolves in the map. All mutations go through `WatorSimulation` methods (`moveEntity`, `removeEntity`, `spawnAt`) so grid and map update together. Alternative considered: grid of object references — rejected; R10/AC 27a-27c specify ID slots plus entity objects.

### D4: Single RNG (R12)

`RandomSource` wraps `Math.random()` in exactly one place and exposes `next()`, `pick(array)`, `shuffle(array)`. `WatorSimulation` owns the sole instance; initialization, turn-order shuffle, and all movement choices draw from it. No other module calls `Math.random()`.

### D5: Chronon algorithm (R6-R9, R16, R17)

1. Snapshot `[...entities.keys()]`, shuffle with RNG (R6).
2. For each ID: look up entity; skip if absent (eaten/died, R6). Newborns are absent from the snapshot, satisfying R6 exclusion without a flag.
3. `entity.act(world)`:
   - Fish (R7): collect empty orthogonal neighbors (toroidal, R5). If any: pick one via RNG, move; if breeding-ready, spawn newborn fish at old cell and reset `breedAge=0`, else `breedAge++`. If none: if breeding-ready reset `breedAge=0`, else `breedAge++`.
   - Shark (R8, R9): `energy -= sharkEnergyCostPerChronon` first; if `energy <= 0` remove self and return. Else collect adjacent fish; if any: pick via RNG, remove fish, move, `energy += sharkEnergyGain`; breeding handling as fish (eating counts as successful move, R9). Else collect empty neighbors and move as fish. Newborn sharks get `initialSharkEnergy` (R9).
4. After all turns: `chronon++`, append `{fish, sharks}` counts to history capped at 500 (R17), evaluate extinction (R16): both zero → `Ecosystem collapsed`; fish zero → `Fish extinct`; sharks zero → `Sharks extinct`; terminal state auto-pauses.

Breed-age semantics: newborn `breedAge=0`; `isBreedingReady` is `breedAge >= breedTime`; age increments after a non-breeding action. With `fishBreedTime=3` first breeding occurs on the 4th action. This is the interpretation confirmed during exploration.

### D6: Initialization (R4)

Exact counts: `fishCount = round(width*height*0.30)`, `sharkCount = round(width*height*0.05)` (2100 fish, 350 sharks at defaults). Build index array `0..N-1`, shuffle via RNG, assign first `fishCount` to fish, next `sharkCount` to sharks. Guarantees no overlap and exact densities. Alternative considered: per-cell probability — rejected; counts would drift from stated densities.

### D7: Phaser presentation (R2, R13-R19)

`BootScene` is minimal (registers `SimulationScene`, no assets to load since rendering is `Graphics`-only). `SimulationScene` owns: one `Graphics` for the world, one for the chart, `Phaser.Text` for stats, and `PhaserButton` instances for Play/Pause, Step, Reset, and five speed buttons (R14). World rendering iterates the flat grid: empty → background (pre-filled rect), fish → green filled circle radius `cell*0.35`, shark → blue filled circle radius `cell*0.45` (R13). No sprites, no grid lines, no animation.

Layout (R14, R19): compute regions from `scale.width/height`. Wide mode: stats left column, world center, controls right column, chart bottom strip. Narrow mode (below a width breakpoint, tablet portrait 744x1133 must remain usable): stats row on top, world center preserving aspect, controls below/right, chart bottom. Cell size = `min(worldW/cols, worldH/rows)`, world centered in its region. `layout()` runs on create and on `scale.on('resize')` (R19); it repositions/resizes buttons via `setPosition`/`setSize` and redraws world/chart. Grid dimensions never change on resize (R19).

Playback (R15, R16, R18): accumulator in `update(time, delta)`; while running and not terminal, advance `floor(accumulator * speed / 1000)` chronons per frame batch, capped to avoid spiral-of-death at 60x. Step button disabled while running (R15); Play disabled while terminal (R16). Speed buttons set `selected` exclusively; changing speed while paused does not resume (R15). Reset calls `simulation.reset()`, clears chart, resumes running (R15). No hidden-tab catch-up (R18): accumulator uses clamped delta.

### D8: History chart (R17)

`WatorSimulation` exposes `history` array of `{chronon, fish, sharks}` capped at 500 (shift oldest). Chart draws two polylines scaled to max population over the window, fish green / shark blue matching world colors from config, no titles/labels (R17). Redrawn each frame batch when chronon advances (cheap at 500 points).

### D9: PWA (R21)

`manifest.webmanifest` references existing `assets/icon-192.png` and `assets/icon-512.png` (plus `icon.svg`), `display: standalone`, theme/background colors matching icon background `#0b2236`. `sw.js` precaches app shell (`index.html`, CSS-free, all `src/**/*.js`, manifest, icons) on install; Phaser CDN is runtime-cached best-effort only (R21/AC 57). Registered from `main.js` guarded by `'serviceWorker' in navigator`. Subpath-safe: all URLs relative (`./`), no leading `/`.

### D10: Documentation (R20)

Every class gets a JSDoc class comment; every static method and public method over 8 lines gets JSDoc; requirement traces (e.g., `// R8: energy decrement before movement`) added where behavior maps to a numbered requirement. Matches existing `PhaserButton.js` style.

## Risks / Trade-offs

- [Phaser CDN unavailable on first load → blank app] → Accept per R21/AC 57; service worker caches CDN script after first successful load for repeat offline visits.
- [60x speed with 7000 cells → frame budget exceeded] → Batch chronons per frame with accumulator cap; rendering is one `Graphics` redraw per frame, not per chronon.
- [No automated tests (PRD Non-Goal) → chronon bugs ship silently] → Manual verification checklist in tasks: breed timing, shark starvation, eating, extinction statuses, reset, resize.
- [Breed-age off-by-one interpretation] → Semantics fixed in D5 and traced in code comments; revisit only via spec change.
- [Narrow-layout breakpoint unspecified in PRD] → Choose breakpoint in implementation (stats/controls stack below ~900px width); tablet 744x1133 verified manually.

## Migration Plan

Greenfield: no existing app behavior to migrate. Deploy as static files; rollback is removing the new files. `PhaserButton.js` and icon assets are reused unchanged.

## Open Questions

- Exact narrow-layout breakpoint and chart height share — deferrable to implementation/manual verification; does not change specs or task breakdown.
