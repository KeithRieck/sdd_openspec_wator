# Proposal

## Why

There is no runnable Wa-Tor application in this directory yet: only the requirements in [prd-v001.md](/Volumes/SSD/Documents/sdd_openspec_wator/muse_ember/prd-v001.md), a reusable [PhaserButton.js](/Volumes/SSD/Documents/sdd_openspec_wator/muse_ember/src/ui/PhaserButton.js), and PWA icon assets exist. This change delivers the browser-based predator-prey simulation described by the PRD as a static, build-free web app with a framework-independent, object-oriented simulation engine.

## What Changes

- Add a static ES2020 web app shell: `index.html` loading Phaser 4.x from CDN, `src/main.js` bootstrapping Phaser, and `src/config.js` holding all programmer-editable constants (grid dimensions, densities, breed times, shark energy values, colors, speeds).
- Add a framework-independent simulation engine in `src/simulation/` built on an `Entity` base class with `Fish` and `Shark` subclasses, a flat grid array plus entity map, a single random-number generator, toroidal orthogonal movement, breeding, shark starvation/eating, extinction detection, and a rolling 500-chronon population history.
- Add Phaser scenes `src/scenes/BootScene.js` and `src/scenes/SimulationScene.js` that own the full window: `Graphics`-based world rendering (green fish circles, larger blue shark circles, no grid lines, no sprites), left-side stats, right-side controls reusing `PhaserButton`, bottom population history chart, responsive wide/narrow layout, and resize handling.
- Add lightweight PWA support: `manifest.webmanifest` and `sw.js` caching the app shell and same-origin assets, reusing existing `assets/icon.svg`, `assets/icon-192.png`, and `assets/icon-512.png`.
- No breaking changes: this is a new application; no existing behavior is modified.

## Capabilities

### New Capabilities

- `wator-simulation`: Toroidal Wa-Tor predator-prey simulation engine, Phaser presentation (world, stats, controls, history chart), playback controls, extinction handling, and PWA shell behavior as specified in `prd-v001.md`.

### Modified Capabilities

- None. No existing specs exist in this project.

## Impact

- New files: `index.html`, `src/main.js`, `src/config.js`, `src/simulation/WatorSimulation.js` (plus entity/RNG modules), `src/scenes/BootScene.js`, `src/scenes/SimulationScene.js`, `sw.js`, `manifest.webmanifest`.
- Reused unchanged: `src/ui/PhaserButton.js`, `assets/icon.svg`, `assets/icon-192.png`, `assets/icon-512.png`.
- Dependencies: Phaser 4.x via CDN script tag only; no build step, no backend, no Node.js runtime dependency.
- Out of scope (per PRD Non-Goals): user-facing parameter controls, seeded RNG, automated tests, TypeScript, DOM overlays, keyboard shortcuts, world editing, sprite art, and chart labels.

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser window - Phaser owns full window, AC 5"]
        Scene["SimulationScene<br/>layout, Graphics rendering, input"]
        Button["PhaserButton<br/>Play/Pause, Step, Reset, speeds"]
        Chart["History chart<br/>rolling 500 chronons"]
        Scene --> Button
        Scene --> Chart
    end
    subgraph Engine["Framework-independent engine, AC 4"]
        Sim["WatorSimulation<br/>flat grid + entity map"]
        Ent["Entity / Fish / Shark<br/>polymorphic act(), AC 58-60"]
        RNG["Single RNG<br/>all random choices, AC 61"]
        Sim --> Ent
        Sim --> RNG
    end
    Scene -->|"step(), reset(), read-only state"| Sim
```

## Chronon Flow

```mermaid
flowchart TD
    A["Snapshot entity IDs, shuffle via single RNG, AC 11"] --> B["Each surviving entity acts at most once; skip dead/eaten, AC 13"]
    B --> C["Entity.act polymorphic, AC 60"]
    C --> D["Fish: move to random empty orthogonal neighbor, AC 14"]
    C --> E["Shark: energy -1 first, AC 18; die at 0, AC 19; else eat fish +3, AC 20-21, or move empty, AC 22"]
    D --> F["Breeding-ready and moved: newborn at old cell, parent timer 0, AC 15/23"]
    E --> F
    F --> G["Newborn cannot act this chronon, AC 12"]
    G --> H["Chronon++, record history, check extinction, AC 37-45"]
```
