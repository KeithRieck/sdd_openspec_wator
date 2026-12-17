# Tasks

## 1. App Shell and Configuration

- [x] 1.1 Create `index.html` loading Phaser 4.1.0 from jsDelivr CDN and `src/main.js` as an ES2020 module; verify by opening the page and confirming no module/CDN errors in the console (R2)
- [x] 1.2 Create `src/config.js` with frozen `CONFIG`: grid 100x70, densities 0.30/0.05, `fishBreedTime=3`, `sharkBreedTime=25`, `initialSharkEnergy=5`, `sharkEnergyGain=3`, `sharkEnergyCostPerChronon=1`, speeds [1,5,10,30,60] default 10, colors (water, fish green, shark blue), history window 500; verify constants match PRD defaults (R4, R18, R20)
- [x] 1.3 Create `src/main.js` Phaser game config (full-window scale, `BootScene`/`SimulationScene`) and service-worker registration guarded by feature check; verify app boots to a Phaser canvas filling the window (R2, R21)

## 2. Simulation Engine

- [x] 2.1 Implement `src/simulation/RandomSource.js` wrapping `Math.random()` in one place with `next()`, `pick()`, `shuffle()`; verify no other engine file calls `Math.random()` via grep (R12)
- [x] 2.2 Implement `src/simulation/Entity.js` base class (`id`, `position`, `breedAge`, `isBreedingReady`) with JSDoc; verify `Fish`/`Shark` extend it (R10, R20)
- [x] 2.3 Implement `src/simulation/Fish.js` `act()` per R7 (move to random empty neighbor, breed/reset/age rules) with JSDoc and requirement traces; verify by code inspection against R7 scenarios
- [x] 2.4 Implement `src/simulation/Shark.js` `act()` per R8/R9 (energy decrement first, starvation removal, eat +gain, empty move, breeding, newborn initial energy) with JSDoc; verify by code inspection against R8/R9 scenarios
- [x] 2.5 Implement `src/simulation/WatorSimulation.js`: flat grid + entity `Map` invariant, exact-count shuffled initialization, toroidal `neighbors()`, `step()` with shuffled snapshot turn order and newborn exclusion, `reset()`, extinction status, 500-sample history; verify grid/entity consistency holds after moves, births, deaths, and eating (R4-R10, R16, R17)

## 3. Phaser Scenes and UI

- [x] 3.1 Implement `src/scenes/BootScene.js` starting `SimulationScene`; verify scene transition with no landing screen (R1)
- [x] 3.2 Implement `src/scenes/SimulationScene.js` world rendering with `Graphics` circles (green fish, larger blue sharks, water background, no grid lines/sprites/animation); verify visually at 100x70 default (R13)
- [x] 3.3 Add stats display (Chronon, Fish, Sharks, Status) on the left and controls on the right reusing `PhaserButton`: Play/Pause, Step, Reset each on own row, speeds 1x/5x/10x/30x/60x in one row with 10x selected; verify layout matches R14
- [x] 3.4 Wire playback: accumulator-driven `update()` at selected speed, Step disabled while running, single-step while paused, speed change while paused does not resume, Reset restarts running at selected speed; verify each behavior per R15/R18 scenarios
- [x] 3.5 Wire extinction handling: auto-pause with `Sharks extinct` / `Fish extinct` / `Ecosystem collapsed`, Play disabled while terminal, `Running`/`Paused` otherwise; verify statuses per R16 scenarios
- [x] 3.6 Implement bottom history chart: green/blue polylines from rolling 500-chronon history, no titles/labels; verify chart spans window bottom and updates per chronon (R17)
- [x] 3.7 Implement responsive `layout()` for wide and narrow/tablet modes plus resize handling preserving aspect ratio and grid dimensions; verify at wide window and 744x1133 viewport with all controls usable (R19)

## 4. PWA Support

- [x] 4.1 Create `manifest.webmanifest` referencing existing `assets/icon-192.png`, `assets/icon-512.png`, `assets/icon.svg` with standalone display; verify manifest parses and icons resolve (R21)
- [x] 4.2 Create `sw.js` precaching app shell and same-origin assets with relative URLs, best-effort runtime cache for Phaser CDN; verify second load works from cache and first load without network shows expected dependency (R21)

## 5. Documentation and Verification

- [x] 5.1 Add JSDoc to every class and every static/public method over 8 lines across new files, with requirement traces; verify by inspecting each new source file (R20)
- [x] 5.2 Manual browser verification pass: launch running at 10x, pause/step/reset, speed changes, extinction statuses, resize reflow, chart scrolling; verify each R1-R21 scenario observable in the running app

## Workflow follow-up

- Archive the change after implementation and verification are complete.
- Verify the archived result.
