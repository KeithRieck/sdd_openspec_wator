# Proposal

## Why

We need a static, browser-based Wa-Tor predator-prey simulation web app that emphasizes simulation correctness, object-oriented ES2020 JavaScript design, and full-window Phaser 4.x rendering with zero build tooling or backend dependencies. Creating this app from `prd-v001.md` establishes a clean separation between a framework-independent cellular automaton engine and a responsive Phaser-native UI and PWA shell.

## What Changes

- **Add `Entity`-based Wa-Tor simulation engine**: Implement a Phaser-independent object-oriented engine (`WatorSimulation`, `Random`, `Entity`, `Fish`, `Shark`) operating on a flat toroidal grid (`100 x 70` default) with a single RNG source, randomized chronon turn order, orthogonal movement, breeding, shark energy/starvation, extinction detection, and a 500-chronon rolling population history.
- **Add Phaser 4.x full-window rendering and UI**: Implement `BootScene`, `SimulationScene`, and `src/ui/` components (`LayoutManager`, `StatsPanel`, `ControlPanel`, `Button`, `PopulationChart`) using Phaser `Graphics` drawing (green fish circles, larger blue shark circles, no sprites or grid lines), speed controls (`1x`, `5x`, `10x`, `30x`, `60x`), action controls (`Play/Pause`, `Step`, `Reset`), live stats, and a dynamic-Y-scaled rolling population history chart with no text labels.
- **Add static ES2020 + subpath-safe PWA shell**: Implement `index.html` (loading Phaser 4.1.0 from jsDelivr CDN), `src/main.js`, `src/config.js`, `manifest.webmanifest`, `sw.js`, and SVG/PNG-free or relative `assets/` icons so the app runs directly as a static site including from a repository subpath.

```mermaid
flowchart LR
    HTML["index.html (Phaser 4.1.0 CDN + ES2020)"] --> Main["src/main.js"]
    Main --> Boot["BootScene"]
    Boot --> SimScene["SimulationScene"]
    SimScene --> Config["src/config.js"]
    SimScene --> Engine["WatorSimulation (Phaser-independent)"]
    SimScene --> UI["src/ui/* (Phaser Graphics & Input)"]
    Engine --> RNG["Random (single Math.random source)"]
    Engine --> Entities["Entity / Fish / Shark"]
    HTML -.-> PWA["manifest.webmanifest + sw.js + assets/"]
```

## Capabilities

### New Capabilities
- `wator-simulation-engine`: Framework-independent Wa-Tor cellular automaton engine with `Entity`/`Fish`/`Shark` class hierarchy, flat toroidal grid, single RNG, chronon execution rules, terminal state detection, and 500-chronon population history.
- `phaser-simulation-ui`: Phaser 4.x scene lifecycle, `Graphics`-based world rendering, responsive wide/tablet layout management, stats panel, speed/action controls, and label-free rolling population history chart.
- `static-pwa-shell`: Static ES2020 module bootstrap, centralized programmer configuration constants, and subpath-safe PWA manifest, service worker, and icon assets.

### Modified Capabilities
- None.

## Impact

- **New Files**: `index.html`, `manifest.webmanifest`, `sw.js`, `assets/` icon(s), `src/main.js`, `src/config.js`, `src/simulation/` (`WatorSimulation.js`, `Entity.js`, `Fish.js`, `Shark.js`, `Random.js`), `src/scenes/` (`BootScene.js`, `SimulationScene.js`), and `src/ui/` (`LayoutManager.js`, `StatsPanel.js`, `ControlPanel.js`, `Button.js`, `PopulationChart.js`).
- **External Dependency**: Phaser `4.1.0` loaded via CDN (`https://cdn.jsdelivr.net/npm/phaser@4.1.0/dist/phaser.min.js`); no Node.js runtime or build step required.
