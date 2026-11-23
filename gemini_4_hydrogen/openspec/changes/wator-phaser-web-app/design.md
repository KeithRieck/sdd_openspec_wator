# Design

## Context

This is a greenfield static ES2020 JavaScript web application implementing the Wa-Tor predator-prey simulation with Phaser 4.1.0 (`https://cdn.jsdelivr.net/npm/phaser@4.1.0/dist/phaser.min.js`). See `proposal.md` for motivation and capabilities, and `specs/*/spec.md` for numbered requirements (`WSE-01`..`WSE-06`, `PUI-01`..`PUI-07`, `PWA-01`..`PWA-03`).

## Goals / Non-Goals

**Goals:**
- Strict separation between the Phaser-independent simulation engine (`src/simulation/`) and the Phaser 4.x presentation/UI layer (`src/scenes/`, `src/ui/`).
- Object-oriented entity model where `Fish` and `Shark` extend `Entity` and encapsulate their own chronon actions (`WSE-01`, `WSE-04`, `WSE-05`).
- Single `Random` RNG source for all stochastic decisions (`WSE-02`).
- Responsive Phaser `Graphics`-based rendering and input across wide desktop and narrow/tablet (`744 x 1133`+) viewports (`PUI-02`, `PUI-03`).
- Subpath-safe static hosting and lightweight PWA caching (`PWA-01`, `PWA-03`).

**Non-Goals:**
- Build tooling, TypeScript, DOM UI overlays, keyboard shortcuts, seeded RNG, automated test runners, or sprite/tilemap assets.

## Class Diagrams

### Simulation Engine (`src/simulation/`)

```mermaid
classDiagram
    class Random {
        +nextFloat() number
        +nextInt(maxExclusive) number
        +pick(array) any
        +shuffle(array) array
    }

    class Entity {
        <<abstract>>
        +id number
        +position number
        +breedAge number
        +bornChronon number
        +isBreedingReady(breedTime) boolean
        +resetBreedAge() void
        +incrementBreedAge() void
        +act(simulation) void
    }

    class Fish {
        +act(simulation) void
    }

    class Shark {
        +energy number
        +act(simulation) void
    }

    class WatorSimulation {
        +width number
        +height number
        +chronon number
        +fishCount number
        +sharkCount number
        +status string
        +grid Array~number~
        +entities Map~number, Entity~
        +history Array~object~
        +reset() void
        +step() void
        +getAdjacentIndices(index) Array~number~
        +getEmptyNeighbors(index) Array~number~
        +getFishNeighbors(index) Array~number~
        +moveEntity(entity, targetIndex) void
        +spawnFish(index) Fish
        +spawnShark(index) Shark
        +removeEntity(entity) void
    }

    Entity <|-- Fish
    Entity <|-- Shark
    WatorSimulation *-- Random : uses single RNG
    WatorSimulation o-- Entity : manages Map & flat grid
```

### Phaser Scenes & UI (`src/scenes/`, `src/ui/`)

```mermaid
classDiagram
    class BootScene {
        +create() void
    }

    class SimulationScene {
        -simulation WatorSimulation
        -layoutManager LayoutManager
        -statsPanel StatsPanel
        -controlPanel ControlPanel
        -populationChart PopulationChart
        -worldGraphics Phaser.GameObjects.Graphics
        -isRunning boolean
        -speed number
        -accumulatorMs number
        +create() void
        +update(time, delta) void
        -handleResize(gameSize) void
        -renderWorld() void
        -syncUI() void
    }

    class LayoutManager {
        +compute(viewportWidth, viewportHeight, gridWidth, gridHeight) object
    }

    class StatsPanel {
        +setBounds(rect) void
        +update(chronon, fishCount, sharkCount, status) void
    }

    class ControlPanel {
        +setBounds(rect) void
        +updateState(isRunning, isTerminal, speed) void
    }

    class Button {
        +setBounds(x, y, width, height) void
        +setEnabled(enabled) void
        +setActive(active) void
    }

    class PopulationChart {
        +setBounds(rect) void
        +render(history) void
    }

    BootScene --> SimulationScene : starts
    SimulationScene *-- WatorSimulation
    SimulationScene *-- LayoutManager
    SimulationScene *-- StatsPanel
    SimulationScene *-- ControlPanel
    SimulationScene *-- PopulationChart
    ControlPanel *-- Button
```

## Decisions

### 1. Flat `Int32Array` / `Array` Grid + `Map<number, Entity>` (`WSE-01`, `WSE-03`)
- **Decision**: Store the toroidal grid as a flat array of length `width * height` holding entity IDs (or `-1` for empty), paired with `entities: Map<number, Entity>`.
- **Rationale**: O(1) cell lookup, O(1) neighbor indexing via precomputed or modular toroidal offsets, and clean ID-snapshot shuffling at the start of each chronon (`WSE-03`) without allocating coordinate objects.
- **Alternative**: 2D array of `Entity | null`. Rejected because `WSE-01` explicitly specifies a flat grid array storing occupying entity IDs or an empty marker.

### 2. Polymorphic `Entity.act(simulation)` (`WSE-04`, `WSE-05`)
- **Decision**: `WatorSimulation.step()` snapshots current entity IDs, shuffles them with `Random.shuffle()`, skips missing IDs or entities with `bornChronon === this.chronon`, and delegates `entity.act(this)` to `Fish` or `Shark`.
- **Rationale**: Keeps species-specific movement, eating, starvation, and breeding rules encapsulated in `Fish` and `Shark` while `WatorSimulation` owns grid invariants and history recording.

### 3. Single `Random` Wrapper (`WSE-02`)
- **Decision**: Create `src/simulation/Random.js` wrapping `Math.random()` in one place (`nextFloat()`, `nextInt()`, `pick()`, `shuffle()`).
- **Rationale**: Satisfies `WSE-02` by guaranteeing no other simulation module calls `Math.random()` directly.

### 4. Phaser `Graphics` World & Dynamic-Max Chart (`PUI-02`, `PUI-06`, `PUI-07`)
- **Decision**: Render the world on a single `Phaser.GameObjects.Graphics` object cleared and redrawn only when chronons advance or the viewport resizes; render `PopulationChart` with `Graphics` polylines scaled dynamically to the max fish/shark count in the current 500-chronon window (minimum floor `10`) and zero text labels. Clamp frame `delta` in `SimulationScene.update()` (e.g., max `100ms`) so hidden-tab throttling does not trigger catch-up bursts (`PUI-07`).
- **Rationale**: Avoids creating `7,000` Phaser `Sprite` objects, keeps rendering fast at `60x` speed, and keeps both fish and shark trend lines legible.

### 5. Responsive `LayoutManager` (`PUI-03`)
- **Decision**: Use `Phaser.Scale.RESIZE` in `src/main.js`. `LayoutManager.compute()` selects **wide mode** (`Stats | World | Controls` row + bottom `Chart`) when viewport width accommodates flanking panels alongside a centered aspect-preserved world, and **compact/tablet mode** (`World` top, `Stats` + `Controls` middle, `Chart` bottom) on narrower/portrait viewports (`744 x 1133`+).
- **Rationale**: Guarantees the `100:70` (or configured) world aspect ratio is preserved and all buttons remain clickable at any window size.

### 6. Relative Paths for Subpath-Safe PWA (`PWA-01`, `PWA-03`)
- **Decision**: Use `./` relative paths in `index.html`, `manifest.webmanifest`, and `sw.js` (`cache-first` for same-origin app shell assets, network/cache best-effort for CDN Phaser).
- **Rationale**: Ensures deployment works at both domain root and repository subpaths (e.g., GitHub Pages).

## Risks / Trade-offs

- **[Phaser 4.1.0 API differences from Phaser 3]** -> Verify `Phaser.Scale.RESIZE`, `Graphics`, `Text`, and pointer `setInteractive` behavior in Phaser `4.1.0` during manual browser verification.
- **[High speed (`60x`) redraw cost]** -> `7,000` cells max (`35%` ~ `2,450` circles) is lightweight for WebGL/Canvas `Graphics`, and we only redraw once per rendered frame even if multiple chronons step in that frame.
- **[CDN Phaser offline first load]** -> Accepted per `PWA-03`; `sw.js` caches same-origin app shell assets reliably and caches Phaser on first successful fetch when possible.
