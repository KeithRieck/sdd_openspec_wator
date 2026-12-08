# Wa-Tor Phaser 4 Web App — Implementation Plan

Build a static, zero-build-step ES2020 JavaScript web application running the Wa-Tor predator-prey cellular automaton using Phaser 4 (loaded via CDN) for full-window rendering and input, with a framework-independent object-oriented simulation engine and lightweight PWA support, per [prd-v001.md](file:///Volumes/SSD/Documents/sdd_openspec_wator/gemini_4_neon/prd-v001.md).

## Architecture Overview

```mermaid
flowchart LR
    HTML["index.html<br/>(Phaser 4.1.0 CDN + ES2020 module)"] --> Main["src/main.js"]
    Main --> Boot["src/scenes/BootScene.js"]
    Boot --> SimScene["src/scenes/SimulationScene.js"]
    SimScene --> Config["src/config.js"]
    SimScene --> Engine["src/simulation/WatorSimulation.js"]
    SimScene --> UI["src/ui/PhaserButton.js<br/>(existing)"]
    Engine --> RNG["src/simulation/Random.js"]
    Engine --> Entity["src/simulation/Entity.js"]
    Entity --> Fish["src/simulation/Fish.js"]
    Entity --> Shark["src/simulation/Shark.js"]
```

## Proposed Files & Changes

### 1. Configuration & Entry Point
- **`[NEW]` `index.html`**: Loads Phaser `4.1.0` from `https://cdn.jsdelivr.net/npm/phaser@4.1.0/dist/phaser.min.js`, links `manifest.webmanifest` and icons from `assets/`, registers `sw.js`, sets full-viewport dark styling (`margin: 0; overflow: hidden`), and loads `src/main.js` as `type="module"`.
- **`[NEW]` `src/config.js`**: Centralizes all programmer-configurable constants (AC #6, #7, #53):
  - Grid: `GRID_WIDTH = 100`, `GRID_HEIGHT = 70`
  - Densities: `FISH_DENSITY = 0.30`, `SHARK_DENSITY = 0.05`
  - Rules: `FISH_BREED_TIME = 3`, `SHARK_BREED_TIME = 25`, `INITIAL_SHARK_ENERGY = 5`, `SHARK_ENERGY_GAIN = 3`, `SHARK_ENERGY_COST = 1`
  - Timing & History: `SPEED_OPTIONS = [1, 5, 10, 30, 60]`, `DEFAULT_SPEED = 10`, `HISTORY_LENGTH = 500`
  - Visuals: water/background colors, green fish color, blue shark color, circle radius ratios (sharks slightly larger than fish), UI panel colors.
- **`[NEW]` `src/main.js`**: Configures and instantiates `Phaser.Game` using `Phaser.Scale.RESIZE` so Phaser owns the entire browser window and responds to resizes (AC #5, #9), registering `[BootScene, SimulationScene]`.

### 2. Framework-Independent Simulation Engine (`src/simulation/`)
All classes will have zero Phaser dependencies (AC #4) and full JSDoc comments with PRD requirement traceability (AC #54, #55).

- **`[NEW]` `src/simulation/Random.js`**: Single RNG wrapper around `Math.random()` providing `next()`, `nextInt(max)`, `pick(array)`, and in-place Fisher-Yates `shuffle(array)` (AC #61). No other file calls `Math.random()`.
- **`[NEW]` `src/simulation/Entity.js`**: Base class storing `id`, `position` (flat grid index), `breedAge`, and `breedTime`, exposing shared helpers (`isBreedingReady()`, `resetBreedAge()`, `incrementBreedAge()`, `act(sim)`) (AC #27, #58, #59, #60).
- **`[NEW]` `src/simulation/Fish.js`**: `Fish extends Entity`. Implements `act(sim)` (AC #14–#17):
  - Increments `breedAge`; finds orthogonal toroidal empty neighbors.
  - If an empty neighbor exists, moves to a random one; if breeding-ready, spawns a new `Fish` at the old cell and resets parent `breedAge` to `0`.
  - If blocked and breeding-ready, resets `breedAge` to `0`; if blocked and not breeding-ready, keeps incremented `breedAge`.
- **`[NEW]` `src/simulation/Shark.js`**: `Shark extends Entity`. Adds `energy` and implements `act(sim)` (AC #18–#26):
  - Decrements `energy` by `sharkEnergyCostPerChronon`; if `energy <= 0`, removes itself immediately without moving or eating.
  - Increments `breedAge`; checks orthogonal toroidal neighbors for fish first, then empty cells.
  - If adjacent fish exist, picks one randomly, eats it (removing the fish and adding `sharkEnergyGain`), and moves there. Otherwise, if empty neighbors exist, moves to a random one.
  - If moved and breeding-ready, spawns a newborn `Shark` (with `energy = initialSharkEnergy`, `breedAge = 0`) at the old cell and resets parent `breedAge` to `0`.
  - If blocked and breeding-ready, resets `breedAge` to `0`; otherwise keeps incremented `breedAge`.
- **`[NEW]` `src/simulation/WatorSimulation.js`**:
  - Maintains flat grid array (`Int32Array` of length `width * height`, `0` = empty, positive integer = entity ID) and `Map<number, Entity>` kept strictly consistent (AC #27a–c).
  - `reset()`: Clears state, populates grid randomly using `FISH_DENSITY` and `SHARK_DENSITY` via the single `Random` instance, sets `chronon = 0`, records initial history sample, and computes status (AC #6, #7, #36).
  - `step()`: Collects current entity IDs, shuffles them via `Random.shuffle()`, iterates and skips any entity no longer in the `Map` (died/eaten), calls `entity.act(this)` (newborns added during the chronon are not in the snapshot list so they wait until next chronon), increments `chronon`, appends `{ fish, sharks }` to the 500-sample rolling history, and evaluates extinction status (`Running`/`Paused`, `Sharks extinct`, `Fish extinct`, `Ecosystem collapsed`) (AC #10–#13, #37–#45).
  - Orthogonal toroidal neighbor lookup helpers (`getNeighborIndices`, `getEmptyNeighbors`, `getFishNeighbors`) and grid mutation helpers (`moveEntity`, `removeEntity`, `spawnFish`, `spawnShark`).

### 3. Phaser Scenes & UI (`src/scenes/`, `src/ui/`)
- **`[EXISTING]` `src/ui/PhaserButton.js`**: Reused as-is for all speed and action buttons.
- **`[NEW]` `src/scenes/BootScene.js`**: Minimal startup scene that immediately starts `SimulationScene` so the app launches directly into a running simulation at `10x` speed with no landing screen (AC #1, #2).
- **`[NEW]` `src/scenes/SimulationScene.js`**:
  - Owns `WatorSimulation`, run state (`running`, `speed`, `accumulator`), Phaser `Graphics` layers (world, chart, panel backgrounds), Phaser `Text` objects (stats: Chronon, Fish, Sharks, Status), and `PhaserButton` controls (`1x`, `5x`, `10x`, `30x`, `60x` in one horizontal row; `Play`/`Pause`, `Step`, `Reset` each on its own row) (AC #30–#36, #44–#47, #50).
  - **Responsive Layout (`layout(width, height)`)**:
    - Wide viewport: Stats on the left, centered aspect-preserving world in the middle, controls on the right, rolling population history chart across the bottom (AC #8, #9, #51).
    - Narrow / tablet viewport (e.g., iPad mini `744 x 1133` CSS px): Reflows cleanly (e.g., world in the upper/center area preserving aspect ratio, stats and controls arranged cleanly below without overlap, history chart across the bottom) (AC #52).
  - **Update Loop**: Advances simulation according to selected chronons/second using `delta` (clamped reasonably without catch-up spikes when tab is hidden) and renders immediate `Graphics` circle updates with no movement interpolation or grid lines (AC #28, #29, #48, #49).
  - **Terminal State Handling**: Auto-pauses on extinction, disables Play and Step while terminal, requires Reset to start a new run (AC #37–#43).

### 4. Lightweight PWA Support
- **`[NEW]` `manifest.webmanifest`**: Relative `start_url: "./"`, `display: "standalone"`, theme/background colors, referencing existing `assets/icon-192.png`, `assets/icon-512.png`, and `assets/icon.svg` (AC #56).
- **`[NEW]` `sw.js`**: Caches the app shell and same-origin assets using relative paths (`./`, `./index.html`, `./src/...`, `./assets/...`, `./manifest.webmanifest`) and uses network-first/cache-fallback for best-effort offline support while allowing CDN Phaser to depend on network if not yet cached (AC #56, #57).

## Verification Plan
Since `prd-v001.md` specifies no automated test suite or build tooling (Non-Goals), we will verify the app by:
1. Running a quick local static HTTP server (e.g., `python3 -m http.server`) and inspecting the live app in the browser.
2. Checking:
   - App starts immediately in a running `10x` simulation with no console errors.
   - Wide layout (stats left, world center, controls right, chart bottom) and narrow/tablet layout (`744 x 1133`) both render cleanly without overlap.
   - Controls: Pause/Play toggles state, Step is disabled while running and advances exactly 1 chronon while paused, speed buttons (`1x`, `5x`, `10x`, `30x`, `60x`) update speed without resuming when paused, Reset creates a new world at chronon `0` and resumes running.
   - Population history chart renders green (fish) and blue (shark) lines with no titles or labels.
   - All classes and public/static methods > 8 lines have JSDoc comments.
