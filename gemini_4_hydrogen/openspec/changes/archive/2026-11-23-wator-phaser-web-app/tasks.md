# Tasks

## 1. Configuration & Static PWA Shell

- [x] 1.1 Create `src/config.js` with centralized model, speed, color, and UI layout constants (`100x70`, `0.30` fish, `0.05` shark, breed times `3`/`25`, shark energy `5`/`3`/`1`, speeds `[1, 5, 10, 30, 60]` default `10`) and verify all constants export cleanly as ES2020 module exports.
- [x] 1.2 Create `assets/` PWA icon(s) depicting circular shark and fish symbols and create `manifest.webmanifest` and `sw.js` using subpath-relative (`./`) URLs for the app shell; verify JSON validity of `manifest.webmanifest` and relative path references.
- [x] 1.3 Create `index.html` loading Phaser `4.1.0` from `https://cdn.jsdelivr.net/npm/phaser@4.1.0/dist/phaser.min.js`, registering `./sw.js`, linking `./manifest.webmanifest`, and loading `./src/main.js` as `type="module"`; verify HTML structure has no DOM UI overlays.

## 2. Simulation Engine (`src/simulation/`)

- [x] 2.1 Create `src/simulation/Random.js` with class-level and public-method JSDoc comments wrapping `Math.random()` (`nextFloat`, `nextInt`, `pick`, `shuffle`) and verify no other simulation module calls `Math.random()`.
- [x] 2.2 Create `src/simulation/Entity.js`, `src/simulation/Fish.js`, and `src/simulation/Shark.js` extending `Entity` with JSDoc comments and requirement traceability; verify `Fish.act()` and `Shark.act()` implement orthogonal toroidal movement, newborn birth-chronon skipping, breeding, blocked breed-timer resets, shark energy decrement/starvation, and fish eating.
- [x] 2.3 Create `src/simulation/WatorSimulation.js` with JSDoc comments managing the flat grid array, `Map<number, Entity>` invariant, single `Random` instance, randomized chronon turn order, extinction status (`Running`, `Paused`, `Sharks extinct`, `Fish extinct`, `Ecosystem collapsed`), `reset()`, and `500`-chronon rolling `history`; verify with a quick Node/browser module smoke check that chronons advance, counts remain consistent with grid slots, and extinction states trigger accurately.

## 3. Phaser Scenes & UI Components (`src/scenes/`, `src/ui/`)

- [x] 3.1 Create `src/ui/LayoutManager.js` with JSDoc comments computing wide (`Stats | World | Controls` + bottom `Chart`) and narrow/tablet (`744 x 1133`+ reflow) rectangles while preserving the world's `width:height` aspect ratio; verify computed bounds do not overlap at `1280x800` and `744x1133`.
- [x] 3.2 Create `src/ui/PhaserButton.js`, `src/ui/StatsPanel.js`, `src/ui/ControlPanel.js`, and `src/ui/PopulationChart.js` with JSDoc comments using Phaser `Graphics` and `Text` (no labels/titles on `PopulationChart`, dynamic Y-max scaling over the 500-chronon window, `1x`/`5x`/`10x`/`30x`/`60x` speed row, separate rows for `Play/Pause`, `Step`, `Reset`); verify each class renders and repositions cleanly on `setBounds()`.
- [ ] 3.3 Create `src/scenes/BootScene.js`, `src/scenes/SimulationScene.js`, and `src/main.js` with JSDoc comments wiring `Phaser.Scale.RESIZE`, immediate `10x` running launch, `Graphics` circle rendering (green fish, larger blue sharks, no grid lines), delta clamping for hidden tabs, button state rules (`Step` disabled while running, `Play` disabled when terminal, `Reset` recovery), and live resize reflow.

## 4. End-to-End Browser Verification

- [ ] 4.1 Serve the directory over HTTP (including a subpath check if applicable) and verify in a headless or interactive browser: zero console errors, immediate `10x` launch, `Pause`/`Step`/`Speed`/`Reset` behavior, dynamic chart rendering without labels, wide and `744 x 1133` tablet layout reflow, and manifest/service-worker registration.
