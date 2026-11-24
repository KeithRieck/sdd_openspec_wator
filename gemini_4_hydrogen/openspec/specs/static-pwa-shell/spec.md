# static-pwa-shell Specification

## Purpose

Defines the static ES2020 module structure, CDN Phaser 4.1.0 bootstrap, centralized programmer configuration constants, and subpath-safe PWA manifest and service worker.

## Requirements

### Requirement: PWA-01 Static ES2020 Bootstrap and File Organization
The application SHALL be organized as a static ES2020 module site with no build step or Node.js runtime dependency, including `index.html`, `src/main.js`, `src/config.js`, `src/simulation/WatorSimulation.js`, `src/scenes/BootScene.js`, `src/scenes/SimulationScene.js`, `src/ui/` helper modules, `sw.js`, `manifest.webmanifest`, and `assets/` icons, loading Phaser 4.1.0 from the jsDelivr CDN in `index.html`.

#### Scenario: S-PWA-01-01 Static file serving without build step
- **WHEN** the directory is served by any static HTTP server (including under a repository subpath)
- **THEN** `index.html` loads Phaser 4.1.0 from CDN and boots `src/main.js` as an ES2020 module without transpilation

### Requirement: PWA-02 Centralized Programmer Configuration Constants
`src/config.js` SHALL expose configurable constants for grid dimensions (`100 x 70`), initial densities (`0.30` fish, `0.05` shark), breed times (`3` fish, `25` shark), shark energy parameters (`5` initial, `3` gain, `1` cost per chronon), speed options (`1`, `5`, `10`, `30`, `60` with default `10`), and world/UI colors so programmers can modify model parameters in one place.

#### Scenario: S-PWA-02-01 Programmer modifies grid dimensions or constants
- **WHEN** a programmer updates grid width/height or model constants in `src/config.js`
- **THEN** the simulation and world renderer automatically adapt and center the updated grid without UI code changes

### Requirement: PWA-03 Subpath-Safe PWA Manifest and Service Worker
The application SHALL provide `manifest.webmanifest`, `sw.js`, and `assets/` icon files showing circular shark and fish symbols, using relative URLs so the app shell and same-origin assets cache and resolve correctly when hosted from a repository subpath, while allowing first-load CDN Phaser availability to depend on the network.

#### Scenario: S-PWA-03-01 Subpath-relative app shell caching
- **WHEN** the service worker installs and serves requests under a subpath deployment
- **THEN** same-origin app shell files and `assets/` icons resolve via relative `./` paths and are cached for offline reuse once loaded
