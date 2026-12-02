# Design: Build the Wa-Tor Simulation Web App

## Context

The change builds a complete application on top of an existing skeleton.
Already present and reusable unchanged: `src/config.js` (all model, color,
speed, and layout constants), `src/main.js` (full-window Phaser 4 `Game` with
`Phaser.Scale.RESIZE` and the scene list), `src/ui/PhaserButton.js` (a
Graphics/Text button with hover, press, disabled, and selected states), and the
PWA icons in `assets/` (SVG plus 192/512 PNGs in the configured palette).

Hard constraints shaping the design:

- The simulation engine must not reference Phaser (spec: simulation-engine 1).
- All randomness flows through exactly one generator (spec: simulation-engine
  5).
- Entities are class instances extending a common `Entity` base, and each
  species decides its own action (spec: simulation-engine 7).
- Rendering is Phaser `Graphics` only, no sprites, no DOM controls (spec:
  world-rendering 1, 3).
- Static files only, no build step, ES2020 modules, Phaser 4.1.0 from CDN
  (spec: app-shell 1, 2, 3).
- No automated tests (PRD non-goal); correctness is verified manually in the
  browser.

See `proposal.md` for motivation and capability boundaries.

## Goals / Non-Goals

**Goals:**

- A simulation engine whose state transitions can be reasoned about cell by
  cell and verified by reading, since there is no test suite.
- A presentation layer that treats the engine as a read/step/reset black box,
  so layout and rendering changes never touch model code.
- Chronon sequencing whose correctness properties (newborns wait, dead are
  skipped, each survivor acts once) fall out of the data structures rather
  than bookkeeping flags.

**Non-Goals:**

- No determinism/seed support; `Math.random()` remains the entropy source.
- No interpolation, animation, world editing, or cell inspection.
- No runtime-configurable model parameters; tuning happens in `src/config.js`.
- No guaranteed offline first load; CDN Phaser remains a network dependency
  until cached (spec: app-shell 7).

## Class Diagram

All classes involved in this change, per the project documentation convention:

```mermaid
classDiagram
    class Random {
        -next() float
        +int(n) int
        +pick(list) Object
        +shuffle(list) Array
    }

    class Entity {
        <<abstract>>
        +int id
        +int index
        +int breedAge
        +int breedTime
        +isBreedingReady() bool
        +act(world)*
    }

    class Fish {
        +act(world)
    }

    class Shark {
        +int energy
        +act(world)
    }

    class WatorSimulation {
        +int width
        +int height
        +Array grid
        +Map entities
        +Random rng
        +int chronon
        +String terminalState
        +Array history
        +constructor(config, rng)
        +reset()
        +step()
        +neighborsOf(index) int[]
        +emptyNeighbors(index) int[]
        +fishNeighbors(index) int[]
        +moveTo(entity, index)
        +spawn(type, index) Entity
        +remove(entity)
        +stats() Object
    }

    class BootScene {
        +create()
    }

    class SimulationScene {
        -WatorSimulation simulation
        -Graphics worldGraphics
        -Graphics chartGraphics
        -PhaserButton playButton
        -PhaserButton stepButton
        -PhaserButton resetButton
        -PhaserButton[] speedButtons
        -bool running
        -int speed
        -Object layout
        +create()
        +update(time, delta)
        -buildControls()
        -relayout()
        -renderWorld()
        -renderStats()
        -renderChart()
        -advance()
        -handleReset()
        -checkTerminal()
    }

    class PhaserButton {
        +constructor(scene, x, y, w, h, label, onClick, style)
        +setEnabled(value)
        +setSelected(value)
        +setLabel(label)
        +setSize(width, height)
        +setPosition(x, y)
        +destroy()
    }

    Entity <|-- Fish
    Entity <|-- Shark
    WatorSimulation o-- Entity : entities Map
    WatorSimulation --> Random : single rng
    WatorSimulation ..> Fish : spawns
    WatorSimulation ..> Shark : spawns
    SimulationScene --> WatorSimulation : step / stats / history
    SimulationScene --> PhaserButton : controls
    BootScene ..> SimulationScene : starts
```

## Decisions

### 1. Engine is a pure state machine behind a narrow facade

`WatorSimulation` owns all state: `grid` (flat `Array(width*height)` of entity
ID or `null`), `entities` (`Map<id, Entity>`), `chronon`, `terminalState`, and
`history`. Entities never reach into the simulation's internals directly;
they act through a small world facade passed to `act(world)` that exposes only
`neighborsOf`, `emptyNeighbors`, `fishNeighbors`, `moveTo`, `spawn`, `remove`,
and `rng`. This keeps species rules inside the species classes (spec:
simulation-engine 7) while the simulation remains the single place that
mutates the grid, which is what makes the grid/entity consistency invariant
(spec: simulation-engine 7.3) enforceable.

*Alternatives considered:* letting entities mutate the grid directly (rejected:
duplicated index bookkeeping in every species, easy to desynchronize);
a separate `World`/`Cell` object per cell (rejected: 7000 objects for no
behavioral gain over a flat array, and the PRD mandates a flat grid array).

### 2. Chronon correctness falls out of the turn-order snapshot

`step()` snapshots `rng.shuffle([...entities.keys()])` once and iterates it:

```mermaid
sequenceDiagram
    participant S as WatorSimulation.step()
    participant R as Random
    participant M as entities Map
    participant E as Entity (Fish/Shark)

    S->>R: shuffle(Array.from(entities.keys()))
    R-->>S: turn order snapshot
    loop each id in snapshot
        S->>M: get(id)
        alt entity gone (eaten/starved)
            M-->>S: undefined -> skip
        else alive
            S->>E: act(worldFacade)
            E->>S: world queries + moveTo/spawn/remove
        end
    end
    S->>S: chronon++, record history sample, evaluate extinction
```

- Newborns are inserted into `entities` during the loop but are absent from
  the snapshot, so they cannot act until the next chronon (spec:
  simulation-engine 6.2) with no `bornThisTurn` flag.
- An entity eaten or starved before its turn is already gone from the `Map`,
  so the `get` returns `undefined` and the turn is skipped (spec:
  simulation-engine 6.3).
- Each survivor appears exactly once in the snapshot and therefore acts at
  most once (spec: simulation-engine 6.1).

*Alternative considered:* iterating the live `Map` while mutating it. Rejected
because insertion during iteration would let newborns act immediately.

### 3. Breeding age increments at the start of the entity's action

The PRD says a creature reproduces "once it has survived a certain number of
chronons" but does not pin the exact increment point. This design increments
`breedAge` as the first thing an entity does on its turn, before resolving
movement, then checks `breedAge >= breedTime`. Consequences: a fish with
`fishBreedTime: 3` reproduces on its third action; a fish that cannot move
still ages and, on the chronon it becomes ready, resets to 0 without leaving
offspring (spec: simulation-engine 9.2), matching the PRD's blocked-breeder
rule. Newborns start at `breedAge` 0 and first act on the following chronon.

### 4. Starvation uses `<= 0` and resolves before movement

Shark energy is decremented at the start of the action (spec:
simulation-engine 10) and the shark is removed immediately when the result
is `<= 0`, before any neighbor query or feeding. The `<= 0` form is used
rather than `=== 0` so a shark can never linger at negative energy if a
future constant change makes the cost exceed 1. Eating adds
`sharkEnergyGain` after the move (spec: simulation-engine 11).

### 5. Initialization uses exact-count placement

`reset()` builds the list of all cell indices, calls `rng.shuffle` once, and
takes the first `round(width*height*fishDensity)` indices for fish and the
next `round(width*height*sharkDensity)` for sharks. This guarantees exact
densities, zero overlap, and a single pass over one RNG stream (spec:
simulation-engine 4, 5). `chronon`, `terminalState`, and `history` are reset
in the same method (spec: simulation-controls 6).

*Alternative considered:* per-cell density thresholding with two independent
rolls per cell. Rejected because counts become random, cells can need
conflict resolution, and it consumes far more of the RNG stream.

### 6. One `Random` class is the only `Math.random()` call site

`Random` wraps `Math.random()` and exposes `next()`, `int(n)`, `pick(list)`,
and `shuffle(list)`. Exactly one instance is constructed at the composition
root (`main.js` passes it into the simulation through the scene) and shared by
initialization, movement choices, and turn-order shuffling (spec:
simulation-engine 5). Nothing else in the codebase may call `Math.random()`.

### 7. Scenes never mutate the model; the scene owns playback state

`SimulationScene` holds the simulation plus presentation state: `running`,
`speed`, `accumulatorMs`, and the computed `layout`. The engine knows nothing
about play/pause/speed/terminal UI. The scene reads `terminalState` after each
`advance()` and translates it into auto-pause, disabled Play, and the status
text (spec: simulation-controls 4, 7; world-rendering 8). This keeps the
engine reusable and the UI rules in one file.

### 8. Chronon pacing uses a capped accumulator

`update(time, delta)` adds `delta` to an accumulator; while the accumulator is
at least `1000 / speed` ms, it subtracts one interval and calls `step()`. Two
guards implement the no-catch-up requirement (spec: simulation-controls 9):

- `delta` is clamped to `SPEED_CONFIG.maxFrameDeltaMs` (already 100 in
  `src/config.js`) before accumulation, so a long hidden-tab gap cannot queue
  an unbounded burst.
- If the simulation becomes terminal mid-loop, the loop stops immediately.

Speed changes simply change the interval divisor; the accumulator is not
reset, so a change applies to subsequent frames (spec: simulation-controls 3).

### 9. One layout function serves wide and compact viewports

`relayout()` reads `window.innerWidth/innerHeight` (via the scale manager's
current size) and computes rectangles from `LAYOUT_CONFIG`:

- **Wide** (`>= wideMinWidth` 920): stats column left, controls column right
  (both clamped between `sidePanelMinWidth` and `sidePanelMaxWidth`), chart
  band (`chartHeightWide`) across the bottom, world centered in the remaining
  rectangle.
- **Compact** (`< 920`, which includes the 744px iPad-mini target): chart band
  (`chartHeightCompact`) across the bottom, world centered in the upper
  region, stats as a horizontal strip above a controls block below the world.
  Speed buttons stay in one row; action buttons stay one per row (spec:
  simulation-controls 2).

The world rectangle is the largest aspect-correct fit of `gridWidth x
gridHeight` inside its region, so changing grid constants requires no layout
code change (spec: world-rendering 5). All buttons are repositioned/resized
through the existing `PhaserButton.setPosition`/`setSize`; `relayout()` runs
on the scale manager's resize event (spec: world-rendering 5.2).

### 10. Rendering redraws one `Graphics` per layer per change

- `worldGraphics`: cleared and redrawn after every chronon (and after reset
  and relayout). Water fill, then one `fillCircle` per living entity, fish
  radius `cellSize * fishRadiusRatio`, sharks `cellSize *
  sharkRadiusRatio`, iterating the `entities` Map (spec: world-rendering 2,
  4). At the default ~2450 entities this is ~2450 `fillCircle` calls per
  chronon on a single Graphics object; no per-cell sprites (spec:
  world-rendering 3).
- `chartGraphics`: redrawn only when a new sample is added (once per chronon,
  not every frame). Fish and shark polylines normalized to the window maximum
  with `minChartScaleFloor` as the scale floor; no text objects are created in
  the chart region (spec: population-history 3, 4).
- Stats text objects are updated only when their value changes.

### 11. Extinction maps to one terminal status string

After each `step()`, the scene calls a single `checkTerminal()` that compares
fish and shark counts captured from the same post-chronon snapshot, so the
both-zero case is unambiguous (spec: simulation-engine 16). Mapping:
sharks 0 and fish > 0 -> `"Sharks extinct"`; fish 0 and sharks > 0 -> `"Fish
extinct"`; both 0 -> `"Ecosystem collapsed"`. Terminal sets `running = false`,
disables Play and Step, and leaves Reset as the only path forward (spec:
simulation-controls 7).

### 12. PWA is a thin cache layer with relative URLs

`manifest.webmanifest` uses `start_url: "./"` and `scope: "./"`, icons from
`assets/` with relative `src`, and the configured background/theme colors.
`index.html` links it relatively and registers `sw.js` relatively, so subpath
hosting works (spec: app-shell 6, 8). The service worker precaches the app
shell (`index.html`, `src/**`, `assets/**`, manifest) on install and serves
same-origin GETs cache-first with a network fallback; the cross-origin Phaser
CDN request is cached opportunistically when fetched, which is why first load
requires network (spec: app-shell 7).

## Risks / Trade-offs

- **[Risk] ~2450 `fillCircle` calls per chronon at 60x may stress integrated
  GPUs or tablets** -> Mitigation: single `Graphics` object, no per-frame
  redraw when paused, and manual verification on the 744px target viewport.
  If profiling shows a problem, the world layer can be redrawn only on chronon
  change (already the case) and circle counts reduced via constants.
- **[Risk] No automated tests means rule regressions are invisible** ->
  Mitigation: the engine is small and pure; every spec scenario in
  `simulation-engine` doubles as a manual checklist. A debug-free manual
  verification pass is part of `tasks.md`.
- **[Risk] `Math.random()`-only RNG prevents reproducible bug reports** ->
  Accepted per PRD non-goals; the `Random` seam keeps a future seeded source a
  one-class change.
- **[Risk] Service worker cache can serve stale modules after an update** ->
  Mitigation: version the cache name in `sw.js` and delete old caches on
  activate.
- **[Risk] Compact layout is underspecified by the PRD** -> Mitigation: the
  wide layout is exact; compact reflow is defined in Decision 9 and validated
  against the 744 x 1133 target. No spec change is needed because the spec
  only requires usability and aspect preservation.

## Migration Plan

Greenfield delivery; nothing to migrate or roll back at runtime.

1. Add files; the app becomes bootable the moment `index.html`, both scenes,
   and the engine exist together.
2. Verify locally by serving the directory with any static server (ES modules
   do not run from `file://`).
3. Deploy by copying the `ergo/` directory to static hosting; the hosted URL
   in `README.md` is the target.
4. Rollback is deleting/reverting the added files; `src/config.js`,
   `src/main.js`, `src/ui/PhaserButton.js`, and `assets/` are untouched, so
   reverting cannot break pre-existing files.

## Open Questions

- Exact pixel sizes, fonts, and spacing of the stats panel and controls are
  left to implementation within `LAYOUT_CONFIG`; the PRD lists this as a known
  gap and it does not affect the approach or task breakdown.
- Whether fish and shark lines should be drawn as filled areas or plain
  polylines is a cosmetic choice deferred to implementation; the spec requires
  only colors and absence of text.
