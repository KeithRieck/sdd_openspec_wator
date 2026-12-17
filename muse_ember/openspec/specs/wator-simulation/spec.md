# wator-simulation Specification

## Purpose

Provides a browser-based Wa-Tor predator-prey cellular automaton that starts running immediately, renders fish and sharks on a toroidal grid with live statistics and population history, and supports pause, single-step, reset, and speed controls. Requirements trace to `prd-v001.md` acceptance criteria (AC) 1-61.

## Requirements

### Requirement: R1 App Launch and File Organization

The system SHALL start directly in a running simulation at 10x speed with no landing page, and SHALL include `index.html`, `src/main.js`, `src/config.js`, `src/simulation/WatorSimulation.js`, `src/scenes/BootScene.js`, `src/scenes/SimulationScene.js`, `sw.js`, `manifest.webmanifest`, and an `assets/` directory. (AC 1, 2)

#### Scenario: Launch starts running at 10x

- **WHEN** the app loads
- **THEN** the simulation is running at 10x speed with no landing or instruction screen

#### Scenario: Required files exist

- **WHEN** the project files are inspected
- **THEN** all files listed in this requirement are present

### Requirement: R2 Phaser Loading and Full-Window Ownership

The system SHALL load Phaser 4.x from a CDN script tag in `index.html`, SHALL load the app through ES2020 modules, and SHALL render and control the entire app window through Phaser-native scenes with no HTML or DOM controls layered over Phaser. (AC 3, 5)

#### Scenario: Phaser loads from CDN

- **WHEN** `index.html` loads
- **THEN** Phaser 4.x is loaded from the CDN and the app boots as ES2020 modules

#### Scenario: No DOM controls

- **WHEN** the app is displayed
- **THEN** all controls are Phaser-native with no HTML or DOM elements overlaid

### Requirement: R3 Framework-Independent Engine

The system SHALL keep all Wa-Tor rules independent from Phaser APIs and Phaser scene objects in the simulation engine. (AC 4)

#### Scenario: Engine has no Phaser dependency

- **WHEN** the simulation engine source is inspected
- **THEN** it contains no Phaser API calls or Phaser scene object references

### Requirement: R4 Grid Initialization

The system SHALL create a rectangular toroidal grid from code constants defaulting to 100 columns by 70 rows, randomly populated at 30% fish density and 5% shark density. (AC 6, 7)

#### Scenario: Default world created

- **WHEN** the simulation initializes
- **THEN** a 100x70 toroidal grid exists with approximately 30% fish and 5% sharks placed without overlap

#### Scenario: Dimensions changed in code

- **WHEN** a programmer changes the grid dimension constants
- **THEN** the world display scales and centers gracefully without UI changes

### Requirement: R5 Toroidal Orthogonal Neighbors

The system SHALL consider only orthogonal neighbors north, east, south, and west, with toroidal edge wrapping. (AC 10)

#### Scenario: Edge wrapping

- **WHEN** an entity at a grid edge evaluates neighbors
- **THEN** neighbors wrap to the opposite edge and only orthogonal cells are considered

### Requirement: R6 Chronon Turn Order

At each chronon start the system SHALL collect current entity IDs, randomize their order, allow each surviving entity to act at most once, prevent entities born during the chronon from acting, and skip entities that died or were eaten before their turn. (AC 11, 12, 13)

#### Scenario: Randomized single action per entity

- **WHEN** a chronon starts
- **THEN** entity IDs are shuffled and each surviving entity acts at most once

#### Scenario: Newborn does not act

- **WHEN** an entity is born during a chronon
- **THEN** that entity does not act until the next chronon

#### Scenario: Eaten entity skipped

- **WHEN** an entity dies or is eaten before its randomized turn
- **THEN** that entity is skipped when its turn is reached

### Requirement: R7 Fish Movement and Breeding

A fish SHALL move to a randomly selected adjacent empty cell when one exists. If breeding-ready and it moves, it SHALL leave a new fish in the old cell and reset its breed timer to 0. If breeding-ready and it cannot move, it SHALL reset its breed timer to 0. If not breeding-ready and it cannot move, it SHALL continue aging. (AC 14, 15, 16, 17)

#### Scenario: Fish moves to empty cell

- **WHEN** a fish acts and at least one adjacent empty cell exists
- **THEN** the fish moves to a randomly selected adjacent empty cell

#### Scenario: Breeding fish reproduces on move

- **WHEN** a breeding-ready fish successfully moves
- **THEN** a new fish occupies the old cell and the parent breed timer resets to 0

#### Scenario: Blocked breeding-ready fish resets timer

- **WHEN** a breeding-ready fish cannot move
- **THEN** its breed timer resets to 0

#### Scenario: Blocked young fish keeps aging

- **WHEN** a fish that is not breeding-ready cannot move
- **THEN** its breed timer continues to increase

### Requirement: R8 Shark Energy, Eating, and Movement

A shark SHALL decrement energy by `sharkEnergyCostPerChronon` before movement or eating, SHALL be removed immediately at 0 energy without moving or eating, SHALL move to a randomly selected adjacent fish and eat it gaining `sharkEnergyGain` when fish are adjacent, and SHALL otherwise move to a randomly selected adjacent empty cell when one exists. (AC 18, 19, 20, 21, 22)

#### Scenario: Energy decremented first

- **WHEN** a shark acts
- **THEN** its energy decreases by the per-chronon cost before any movement or eating

#### Scenario: Starving shark removed

- **WHEN** shark energy reaches 0 after the decrement
- **THEN** the shark is removed immediately without moving or eating

#### Scenario: Shark eats adjacent fish

- **WHEN** a surviving shark has adjacent fish
- **THEN** the shark moves onto a randomly selected fish cell, the fish is removed, and shark energy increases by the gain value

#### Scenario: Shark moves to empty cell

- **WHEN** a shark has no adjacent fish and at least one adjacent empty cell
- **THEN** the shark moves to a randomly selected adjacent empty cell

### Requirement: R9 Shark Breeding

If a shark is breeding-ready and successfully moves, including by eating a fish, the system SHALL leave a newborn shark in the old cell and reset the parent breed timer to 0, initializing newborn energy to `initialSharkEnergy`. If breeding-ready and it cannot move, it SHALL reset its breed timer to 0. If not breeding-ready and it cannot move, it SHALL continue aging. (AC 23, 24, 25, 26)

#### Scenario: Breeding shark reproduces on move

- **WHEN** a breeding-ready shark successfully moves or eats
- **THEN** a newborn shark with initial energy occupies the old cell and the parent breed timer resets to 0

#### Scenario: Blocked breeding-ready shark resets timer

- **WHEN** a breeding-ready shark cannot move
- **THEN** its breed timer resets to 0

#### Scenario: Blocked young shark keeps aging

- **WHEN** a shark that is not breeding-ready cannot move
- **THEN** its breed timer continues to increase

### Requirement: R10 Entity Storage Model

The system SHALL store state as a flat grid array plus entity objects extending a common `Entity` base class, where each entity carries an ID, a flat grid index position, and a breed age, sharks additionally carry energy, each grid slot holds the occupying entity ID or an empty marker, and grid and entities remain consistent. (AC 27, 27a, 27b, 27c, 58, 59)

#### Scenario: Grid and entities consistent

- **WHEN** any move, birth, death, or eating occurs
- **THEN** the entity ID in the grid cell matches the entity occupying that cell and the entity position matches the cell index

#### Scenario: Shared entity behavior

- **WHEN** entity behavior is inspected
- **THEN** `Fish` and `Shark` extend `Entity` and share position, breed age, and breeding readiness

### Requirement: R11 Polymorphic Entity Actions

The system SHALL let each entity class decide its own action during a chronon. (AC 60)

#### Scenario: Entity decides its action

- **WHEN** an entity's turn arrives
- **THEN** the entity's own class behavior determines its movement, eating, and breeding

### Requirement: R12 Single Random Source

The system SHALL draw every random choice, including initialization, movement selection, and turn-order shuffling, from exactly one random-number generator. (AC 61)

#### Scenario: All randomness from one source

- **WHEN** random choices are made anywhere in the simulation
- **THEN** they draw from the single generator rather than multiple `Math.random()` call sites

### Requirement: R13 World Rendering

The system SHALL draw empty water as the background and fish and sharks as abstract circles with no grid lines, using Phaser `Graphics` drawing rather than per-cell sprites, with immediate per-chronon updates and no movement animation. Fish SHALL be green circles and sharks SHALL be larger blue circles. (AC 28, 29, 50)

#### Scenario: World drawn with Graphics circles

- **WHEN** the world is rendered
- **THEN** water fills the background, fish appear as green circles, sharks as larger blue circles, and no grid lines or sprites appear

#### Scenario: Immediate updates without animation

- **WHEN** the world advances by one or more chronons
- **THEN** the display updates immediately with no per-cell movement animation

### Requirement: R14 Stats and Controls Layout

The system SHALL place Chronon, Fish, Sharks, and Status on the left side of the main world display, controls on the right side, speed buttons `1x`, `5x`, `10x`, `30x`, `60x` in one horizontal row, and only Play/Pause, Step, and Reset action buttons each on its own row. (AC 30, 31, 32, 33)

#### Scenario: Wide layout placement

- **WHEN** the app is viewed on a wide browser window
- **THEN** stats are on the left, the world is in the center, controls are on the right, and the history chart is across the bottom

#### Scenario: Control arrangement

- **WHEN** controls are displayed
- **THEN** the five speed buttons form one horizontal row and Play/Pause, Step, and Reset each occupy their own row

### Requirement: R15 Playback Behavior

While running the system SHALL disable Step and apply speed changes during subsequent updates. While paused it SHALL allow Step to advance exactly one chronon and SHALL keep speed changes from resuming. Reset SHALL create a new random world, set chronon to 0, clear extinction status and history, and resume running at the selected speed. (AC 34, 35, 36)

#### Scenario: Step disabled while running

- **WHEN** the simulation is running
- **THEN** Step is disabled and speed changes take effect on subsequent updates

#### Scenario: Single step while paused

- **WHEN** the simulation is paused and Step is activated
- **THEN** exactly one chronon advances and the simulation remains paused

#### Scenario: Reset starts new run

- **WHEN** Reset is activated
- **THEN** a new random world starts at chronon 0, running at the selected speed, with history and extinction status cleared

### Requirement: R16 Extinction and Status

If either population reaches zero the system SHALL auto-pause and display a terminal status: `Sharks extinct`, `Fish extinct`, or `Ecosystem collapsed` when both reach zero in the same chronon. While not terminal it SHALL display `Running` or `Paused`, and while terminal it SHALL keep Play disabled until Reset. (AC 37, 38, 39, 40, 41, 42, 43)

#### Scenario: Sharks extinct

- **WHEN** sharks reach zero while fish remain
- **THEN** the simulation auto-pauses displaying `Sharks extinct` with Play disabled

#### Scenario: Fish extinct

- **WHEN** fish reach zero while sharks remain
- **THEN** the simulation auto-pauses displaying `Fish extinct` with Play disabled

#### Scenario: Ecosystem collapsed

- **WHEN** fish and sharks both reach zero in the same chronon
- **THEN** the simulation auto-pauses displaying `Ecosystem collapsed` with Play disabled

#### Scenario: Running and paused status

- **WHEN** the simulation is not terminal
- **THEN** status displays `Running` while running and `Paused` while paused

### Requirement: R17 Population History Chart

The system SHALL render the population history horizontally across the bottom of the window, recording one sample per chronon in a rolling window of 500 chronons, drawing fish and shark lines in the same green and blue colors as the world and stats, with no chart titles or text labels. (AC 44, 45, 46, 47)

#### Scenario: Rolling history chart

- **WHEN** population history is recorded and rendered
- **THEN** one sample per chronon is kept for the latest 500 chronons and green/blue lines are drawn across the bottom without titles or labels

### Requirement: R18 Speed and Timing

The system SHALL advance the simulation according to the selected chronons-per-second speed as normally as the browser allows, with no special catch-up compensation when the tab is hidden or throttled. Default speed SHALL be 10x with supported choices 1x, 5x, 10x, 30x, 60x. (AC 48, 49)

#### Scenario: Speed-driven advancement

- **WHEN** Phaser update frames occur
- **THEN** the simulation advances at the selected chronons-per-second rate

#### Scenario: No catch-up after throttling

- **WHEN** the browser tab is hidden or throttled
- **THEN** no special real-time preservation or catch-up compensation occurs

### Requirement: R19 Responsive Layout

The system SHALL gracefully scale and center the world display when grid constants change, SHALL recompute layout and rendering scale on browser resize without changing grid dimensions, and SHALL reflow on tablet or narrow windows while preserving world aspect ratio and keeping all controls usable. Minimum tablet viewport assumption is 744x1133 CSS pixels. (AC 8, 9, 51, 52)

#### Scenario: Resize recomputes layout

- **WHEN** a browser resize occurs
- **THEN** layout and rendering scale are recomputed without changing simulation grid dimensions

#### Scenario: Narrow window reflow

- **WHEN** the app is viewed on a tablet or narrow window
- **THEN** the display reflows preserving world aspect ratio with all controls usable

### Requirement: R20 Configuration and Documentation

The system SHALL make grid dimensions, densities, breed times, shark energy values, colors, and speed options easy for programmers to change in code constants, SHALL use JSDoc-style comments for every class, and SHALL document static methods and public methods exceeding 8 lines with JSDoc. (AC 53, 54, 55)

#### Scenario: Constants centralized

- **WHEN** a programmer changes model parameters
- **THEN** grid dimensions, densities, breed times, energy values, colors, and speeds are editable in code constants without UI changes

#### Scenario: JSDoc coverage

- **WHEN** source files are inspected
- **THEN** every class has a JSDoc comment and every qualifying method has a JSDoc comment

### Requirement: R21 PWA Support

The system SHALL include a manifest and service worker caching the app shell and same-origin assets, and SHALL allow first-load or offline behavior to depend on network availability if the CDN Phaser script has not already been loaded and cached. (AC 56, 57)

#### Scenario: App shell cached

- **WHEN** the app has loaded successfully
- **THEN** the manifest and service worker cache the app shell and same-origin assets for repeat visits

#### Scenario: First load depends on network

- **WHEN** the Phaser CDN script has not been loaded and cached
- **THEN** first-load behavior depends on network availability
