# Tasks

Tasks reference spec requirements as `<capability> <requirement>[.scenario]`.
Verification is manual (browser + source inspection) because automated tests
are a PRD non-goal.

## 1. App shell and boot path

- [ ] 1.1 Create `index.html` at the project root: a `<div id="game-container">`, a CDN script tag for `https://cdn.jsdelivr.net/npm/phaser@4.1.0/dist/phaser.min.js`, and `<script type="module" src="./src/main.js">`; link `./manifest.webmanifest` and register `./sw.js` with a relative path. Verify by serving the directory statically and confirming the page loads Phaser from the CDN and resolves every reference relative to a subpath (app-shell 1, 2, 7, 8).
- [ ] 1.2 Create `src/scenes/BootScene.js` with a JSDoc class comment; it performs any preload needed and immediately starts `SimulationScene`, rendering nothing persistent. Verify the app transitions straight into the simulation with no landing/instruction screen (simulation-controls 1; app-shell 5).
- [ ] 1.3 Create `src/scenes/SimulationScene.js` as a bootable stub (JSDoc class comment, `create()`/`update()` methods, empty water background fill). Verify `src/main.js` now boots end-to-end with no missing-module errors and shows the water background filling the window (app-shell 1.1; world-rendering 1).

## 2. Simulation engine core

- [ ] 2.1 Create `src/simulation/Random.js`: the only `Math.random()` call site, exposing `next()`, `int(n)`, `pick(list)`, and `shuffle(list)`, with JSDoc on the class and each method. Verify by source inspection that `Math.random` appears exactly once in the codebase and that substituting a deterministic stub makes all draws predictable (simulation-engine 5).
- [ ] 2.2 Create `src/simulation/Entity.js`: abstract-style base class with `id`, flat-grid `index`, `breedAge`, `breedTime`, `isBreedingReady()`, and a documented abstract `act(world)` contract; class-level JSDoc. Verify `Fish` and `Shark` instances pass `instanceof Entity` and inherit position/breed-age/readiness behavior (simulation-engine 7.4).
- [ ] 2.3 Create `src/simulation/Fish.js` and `src/simulation/Shark.js`, each extending `Entity` with class-level JSDoc and its own `act(world)`. Verify each species resolves its action through its own class method, and that `Shark` additionally carries `energy` (simulation-engine 7, 7.5).
- [ ] 2.4 Create `src/simulation/WatorSimulation.js` with the flat `grid` array (entity ID or `null` per cell), `entities` Map, `chronon`, `terminalState`, `history`, and toroidal `neighborsOf`/`emptyNeighbors`/`fishNeighbors` over the four orthogonal directions. Verify a 100x70 world has 7000 slots, top-row north wraps to the bottom row, rightmost east wraps to the leftmost column, and diagonals are never returned (simulation-engine 2, 3).
- [ ] 2.5 Implement `reset()` with exact-count shuffled placement: fish = round(cells * fishDensity), sharks = round(cells * sharkDensity), all on distinct cells; reset `chronon`, `terminalState`, and `history`. Verify a default reset yields exactly 2100 fish and 350 sharks with no shared cells, and that re-resetting produces a different arrangement (simulation-engine 4).
- [ ] 2.6 Implement `step()` as the turn-order snapshot loop from design Decision 2: shuffle current entity IDs once, skip IDs no longer in the Map, call `act(worldFacade)` at most once per survivor, then increment `chronon`, append one history sample, and evaluate extinction. Verify a chronon is a permutation of the starting IDs, an entity created mid-chronon does not act until the next chronon, and an entity removed before its turn is skipped (simulation-engine 6).
- [ ] 2.7 Implement the world facade methods `moveTo(entity, index)`, `spawn(type, index)`, and `remove(entity)` as the only mutators of `grid` and `entities`. Verify after a sequence of moves, births, and deaths that every non-empty grid slot's ID matches an entity whose `index` points back to that slot (simulation-engine 7.1, 7.2, 7.3).

## 3. Species behavior rules

- [ ] 3.1 Implement `Fish.act`: increment `breedAge`; if any orthogonal neighbor is empty, move to `rng.pick(emptyNeighbors)`; then apply the breeding matrix (ready + moved -> leave new fish at old index and reset age to 0; ready + blocked -> reset age to 0, no offspring; not ready + blocked -> keep aging). Verify each branch against a hand-set board: two empty neighbors moves into one of them, a fully surrounded fish stays, and a ready fish that moves leaves a fish behind with parent age 0 (simulation-engine 8, 9).
- [ ] 3.2 Implement `Shark.act`: decrement `energy` by `sharkEnergyCostPerChronon` and remove immediately on `<= 0`; otherwise prefer `rng.pick(fishNeighbors)` (eat: remove the fish, add `sharkEnergyGain`) or fall back to `rng.pick(emptyNeighbors)`; then apply the same breeding matrix, with eating counting as a successful move. Verify a 1-energy shark is removed without moving or feeding, a 5-energy shark drops to 4 before acting, a shark with both fish and empty neighbors chooses a fish, and a breeding shark that eats leaves a newborn at its old cell (simulation-engine 10, 11, 12, 13).
- [ ] 3.3 Implement newborn shark initialization so `spawn('shark', ...)` always sets `energy = initialSharkEnergy`, independent of the parent's energy. Verify a shark at 12 energy that reproduces produces a newborn with exactly 5 energy while the parent's energy is otherwise unchanged (simulation-engine 14).
- [ ] 3.4 Implement post-chronon statistics and extinction evaluation in `WatorSimulation`: expose `chronon`, fish count, shark count, and one history sample per chronon; set `terminalState` to `Sharks extinct`, `Fish extinct`, or `Ecosystem collapsed` from the same post-chronon counts, and make `step()` a no-op once terminal. Verify counts match the living entities after a chronon, 10 chronons yield 10 samples, and each terminal variant triggers from a hand-set board and blocks further advancement (simulation-engine 15, 16).

## 4. World rendering and layout

- [ ] 4.1 Implement `SimulationScene` world rendering on a single `Graphics` object: water fill plus one `fillCircle` per entity from the `entities` Map, using `fish`/`shark` colors, `fishRadiusRatio`/`sharkRadiusRatio` from config, and no grid lines. Verify fish are green circles, sharks are slightly larger blue circles, empty cells show only water, and the display list contains no per-cell sprites (world-rendering 2, 3).
- [ ] 4.2 Wire chronon-driven redraws: repaint the world after each `step()` and after reset, with no interpolation. Verify a single-step shows all creatures in their new cells on the very next frame with no sliding motion (world-rendering 4).
- [ ] 4.3 Implement `relayout()` from design Decision 9: wide layout with stats left, world center, controls right, chart band along the bottom; compact layout below 920px with a stats strip, world, and controls stacked above the chart band. Subscribe it to the scale manager resize event. Verify at 1440px wide the three regions flank the world correctly, at 744x1133 every region and control remains visible and usable, and resizing never changes grid dimensions or simulation state (world-rendering 5, 6, 7).
- [ ] 4.4 Implement aspect-correct world scaling and centering from the grid constants so the world fits its region without distortion. Verify temporarily changing `gridWidth`/`gridHeight` in `src/config.js` rescales and recenters the world with no UI code changes (world-rendering 5.1).
- [ ] 4.5 Implement the stats panel showing Chronon, Fish, Sharks, and Status, with Fish and Sharks values in the configured green/blue, updated when values change. Verify the displayed numbers match the simulation after running and stepping, and Status reads Running, Paused, or the terminal message in the corresponding states (world-rendering 8).

## 5. Playback controls and pacing

- [ ] 5.1 Build the controls with the existing `src/ui/PhaserButton.js`: one row of speed buttons 1x/5x/10x/30x/60x with a selected state, and Play/Pause, Step, and Reset each on their own row. Verify the speed buttons share one horizontal row, the three action buttons are the only actions and each owns a row, and the selected speed is visually indicated (simulation-controls 2).
- [ ] 5.2 Implement playback state (`running`, `speed`, default 10) and Play/Pause toggling, with Step disabled while running. Verify launch auto-starts a running world at 10x with no start screen, pausing stops advancement and enables Step, and resuming continues at the selected speed (simulation-controls 1, 3, 4).
- [ ] 5.3 Implement single-step while paused: exactly one `step()` then remain paused. Verify stepping from chronon 10 lands on 11 and the simulation stays paused (simulation-controls 5).
- [ ] 5.4 Implement Reset: rebuild a random world via `reset()`, set chronon 0, clear terminal status and history, and resume running at the currently selected speed. Verify reset from a paused mid-run and from each terminal state both produce a fresh running world with an empty chart (simulation-controls 6).
- [ ] 5.5 Implement terminal handling in `checkTerminal()`: auto-pause, disable Play and Step, show the terminal status text, and require Reset. Verify reaching each extinction variant pauses the simulation, disables Play, blocks Step, and that only Reset starts a new run (simulation-controls 7).
- [ ] 5.6 Implement accumulator pacing in `update(time, delta)` from design Decision 8: clamp `delta` to `SPEED_CONFIG.maxFrameDeltaMs`, accumulate, and call `step()` per whole `1000/speed` interval, stopping if terminal. Verify running at 10x for ~10 seconds advances ~100 chronons, speed changes take effect on subsequent frames without resetting the world, and returning from a long-hidden tab does not burst-replay elapsed chronons (simulation-controls 8, 9).

## 6. Population history chart

- [ ] 6.1 Implement the rolling 500-sample history in the engine (or its history collaborator) with one sample per chronon. Verify after 20 chronons there are 20 ordered samples and after 501 chronons exactly 500 are retained with chronon 2's sample the oldest (population-history 1).
- [ ] 6.2 Implement `chartGraphics` rendering across the bottom band: fish and shark polylines in the configured green/blue, redrawn when a new sample arrives, with no text objects in the chart region. Verify the chart spans the window bottom, line colors match world/stats colors, and no titles, labels, or legends appear (population-history 2, 3, 4).
- [ ] 6.3 Clear the chart on reset. Verify activating Reset removes the previous run's lines and the chart accumulates only samples from the new run (population-history 5).

## 7. PWA assets and offline behavior

- [ ] 7.1 Create `manifest.webmanifest` with app name, `start_url`/`scope` of `./`, standalone display, configured theme/background colors, and relative 192px/512px icon entries using the existing circle-design PNGs in `assets/`. Verify the manifest is linked, parses, and the icons render in an install prompt or devtools Application panel (app-shell 6).
- [ ] 7.2 Create `sw.js`: versioned cache name, precache the app shell (`index.html`, `src/**`, `assets/**`, manifest) on install, delete old caches on activate, serve same-origin GETs cache-first with network fallback, and opportunistically cache the CDN Phaser response. Verify a first online load followed by an offline reload runs the simulation, that all references resolve under a subpath, and that a cache-name bump replaces the old cache (app-shell 7, 8).

## 8. Documentation conventions and integration pass

- [ ] 8.1 Audit every class for a class-level JSDoc comment and every static or public method longer than 8 lines for JSDoc, and align trace comments with this change's requirement numbering instead of the stale `PWA-xx`/`WSE-xx`/`PUI-xx` IDs in `src/config.js`. Verify by source inspection that all classes/methods meet the convention and no dangling trace IDs remain (app-shell 4, 5).
- [ ] 8.2 Run the full manual verification sweep against all five specs: launch behavior, toroidal movement and both species' rule matrices, extinction variants, resize between wide and 744x1133 compact layouts, speed changes while running and paused, reset from every state, chart rolling window, and offline reload. Verify each scenario in `specs/*/spec.md` passes or record the discrepancy before archiving (all capabilities).

## Workflow follow-up

- Archive the change with `/opsx-archive-change` after the manual verification sweep passes.
- Verify the archived result under `openspec/changes/archive/` and that main specs were synced.
