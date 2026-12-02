# Proposal: Build the Wa-Tor Simulation Web App

## Why

The `ergo/` project is currently a non-bootable skeleton: `src/main.js` imports
`BootScene` and `SimulationScene` that do not exist, there is no `index.html`,
and there is no simulation engine at all. The approved PRD (`prd-v001.md`) fully
specifies a browser-based Wa-Tor predator-prey simulation, but none of its
observable behavior exists yet. This change builds the complete application so
the PRD's acceptance criteria are satisfied for the first time.

## What Changes

- Add a framework-independent, object-oriented simulation engine
  (`src/simulation/`) with an `Entity` base class, `Fish` and `Shark`
  subclasses, a single shared random-number generator, and a
  `WatorSimulation` coordinator that advances the world in discrete chronons.
- Add the Phaser 4 presentation layer: a boot scene and a simulation scene that
  render the world, population stats, playback/speed controls, and a rolling
  population history chart using Phaser `Graphics` only (no sprites, no DOM
  controls).
- Add the static app shell: `index.html` loading Phaser 4.1.0 from the jsDelivr
  CDN and the app via ES2020 modules, plus `manifest.webmanifest` and `sw.js`
  for lightweight PWA support that works from a repository subpath.
- Reuse the existing `src/config.js`, `src/main.js`, and
  `src/ui/PhaserButton.js` as-is where they already satisfy the PRD.

```mermaid
flowchart TD
    subgraph Shell["App shell (static files)"]
        Index["index.html<br/>Phaser 4 CDN + ES modules"]
        PWA["manifest.webmanifest + sw.js"]
    end

    subgraph Presentation["Phaser presentation layer"]
        Boot["BootScene"]
        Scene["SimulationScene<br/>world, stats, controls, chart"]
        Button["PhaserButton"]
    end

    subgraph Engine["Simulation engine (no Phaser)"]
        Sim["WatorSimulation<br/>grid + entities + chronon loop"]
        Entity["Entity base class"]
        Fish["Fish"]
        Shark["Shark"]
        Rng["Random (single source)"]
    end

    Index --> Boot --> Scene
    Scene -->|step / reset / stats / history| Sim
    Sim --> Entity
    Entity --> Fish
    Entity --> Shark
    Sim --> Rng
    Scene --> Button
```

## Capabilities

### New Capabilities

- `simulation-engine`: The framework-independent Wa-Tor model. Toroidal grid
  with a flat cell array of entity IDs, entity objects (`Entity` base with
  `Fish`/`Shark` subclasses), the single random-number source, chronon
  sequencing with randomized turn order, movement/breeding/starvation rules,
  population statistics, and extinction detection.
- `world-rendering`: Phaser-native rendering of the world as abstract circles
  on a water background, responsive scaling and centering of the fixed logical
  grid, the wide and compact layouts, and the population stats panel.
- `simulation-controls`: Playback behavior and Phaser-native controls —
  auto-start at 10x, Play/Pause, single-step, reset, speed selection, run
  status and terminal extinction states, and chronon pacing from Phaser update
  frames.
- `population-history`: One population sample per chronon over a rolling
  500-chronon window and the label-free fish/shark line chart rendered across
  the bottom of the window.
- `app-shell`: The static file layout, CDN-loaded Phaser 4 with ES2020 module
  entry, programmer-editable configuration constants, JSDoc documentation
  conventions, and the manifest/service-worker PWA layer for subpath static
  hosting.

### Modified Capabilities

None. `openspec/specs/` is empty; this change introduces the project's first
capabilities.

## Impact

- **New files**: `index.html`, `sw.js`, `manifest.webmanifest`,
  `src/simulation/Random.js`, `src/simulation/Entity.js`,
  `src/simulation/Fish.js`, `src/simulation/Shark.js`,
  `src/simulation/WatorSimulation.js`, `src/scenes/BootScene.js`,
  `src/scenes/SimulationScene.js`, and optionally `src/ui/` helper classes for
  the stats panel and history chart.
- **Existing files reused unchanged**: `src/config.js`, `src/main.js`,
  `src/ui/PhaserButton.js`, and the icons in `assets/`.
- **Dependencies**: none beyond the Phaser 4.1.0 CDN script tag; no build step,
  no backend, no runtime Node.js dependency.
- **Constraints honored**: simulation engine must not import or reference
  Phaser; all randomness flows through one generator; rendering uses Phaser
  `Graphics` only; no automated tests are added (PRD non-goal).
