# wator-simulation-engine Specification

## Purpose

Defines the framework-independent Wa-Tor predator-prey cellular automaton engine, its toroidal grid and entity state model, randomized chronon execution rules, extinction detection, and rolling population history.

## Requirements

### Requirement: WSE-01 Toroidal Grid Initialization and State Consistency
The simulation engine SHALL maintain a rectangular toroidal grid using configurable width and height constants (default `100` columns by `70` rows) stored as a flat grid array of cell slots containing either an occupying entity ID or an empty marker, synchronized with entity objects extending a common base entity class where each entity stores an ID, flat grid index position, and breed age, and sharks additionally store energy.

#### Scenario: S-WSE-01-01 Default grid creation and density population
- **WHEN** the simulation initializes with default configuration constants
- **THEN** the engine creates a `100 x 70` flat grid and randomly populates cells at `30%` fish density and `5%` shark density with no cell occupied by more than one entity

#### Scenario: S-WSE-01-02 Grid and entity synchronization invariant
- **WHEN** any entity is spawned, moved, eaten, or removed
- **THEN** the flat grid slot at the entity's index SHALL reference that entity's ID and vacated slots SHALL contain the empty marker

### Requirement: WSE-02 Framework Independence and Single RNG
The simulation engine SHALL have zero dependencies on Phaser APIs or scene objects and SHALL draw every random choice—including initial population placement, chronon turn-order shuffling, and neighbor selection—from a single random-number generator backed by `Math.random()`.

#### Scenario: S-WSE-02-01 Single RNG usage
- **WHEN** the simulation initializes or advances a chronon
- **THEN** all random selections are routed through the single RNG instance rather than direct `Math.random()` calls scattered across entity or grid methods

### Requirement: WSE-03 Chronon Turn Order and Newborn/Dead Guardrails
At the start of each chronon, the engine SHALL collect all current entity IDs, randomize their order, and allow each surviving entity to act at most once, skipping entities born during the current chronon and entities that died or were eaten before their turn.

#### Scenario: S-WSE-03-01 Newborn does not act in birth chronon
- **WHEN** an entity reproduces during chronon $N$
- **THEN** the newborn entity SHALL NOT act during chronon $N$ and SHALL become eligible to act in chronon $N + 1$

#### Scenario: S-WSE-03-02 Eaten or starved entity is skipped
- **WHEN** an entity is eaten or dies before its randomized turn in the current chronon
- **THEN** the engine SHALL skip that entity ID when its turn is reached

### Requirement: WSE-04 Orthogonal Toroidal Movement and Fish Behavior
Each entity SHALL evaluate only orthogonal neighbors (north, east, south, west) with toroidal edge wrapping, and a fish SHALL move to a randomly selected adjacent empty cell if one exists; when breeding-ready (`breedAge >= fishBreedTime`), a moving fish leaves a newborn fish at its old cell and resets its breed timer to `0`, a blocked breeding-ready fish resets its breed timer to `0`, and a blocked non-breeding-ready fish continues aging its breed timer.

#### Scenario: S-WSE-04-01 Fish moves and breeds into old cell
- **WHEN** a fish with `breedAge >= fishBreedTime` has at least one adjacent empty orthogonal cell
- **THEN** the fish moves to a randomly chosen adjacent empty cell, leaves a new fish with breed age `0` in its previous cell, and resets its own breed age to `0`

#### Scenario: S-WSE-04-02 Fish blocked while breeding-ready
- **WHEN** a fish with `breedAge >= fishBreedTime` has no adjacent empty orthogonal cells
- **THEN** the fish stays in place and resets its breed age to `0`

#### Scenario: S-WSE-04-03 Fish blocked while not breeding-ready
- **WHEN** a fish with `breedAge < fishBreedTime` has no adjacent empty orthogonal cells
- **THEN** the fish stays in place and increments its breed age

### Requirement: WSE-05 Shark Energy, Hunting, Starvation, and Breeding
When a shark acts, it SHALL decrement energy by `sharkEnergyCostPerChronon` and die immediately if energy reaches `0`; otherwise it SHALL move to a random adjacent fish cell (eating the fish and gaining `sharkEnergyGain`) or, if none, a random adjacent empty cell, handling breeding and blocked breed-timer resets.

#### Scenario: S-WSE-05-01 Shark starves before moving
- **WHEN** a shark acts and its energy reaches `0` after subtracting `sharkEnergyCostPerChronon`
- **THEN** the shark is removed from the grid immediately without moving or eating adjacent fish

#### Scenario: S-WSE-05-02 Shark eats adjacent fish and breeds
- **WHEN** a surviving shark has at least one adjacent fish and `breedAge >= sharkBreedTime`
- **THEN** the shark moves to a randomly selected adjacent fish cell, removes the eaten fish, gains `sharkEnergyGain`, leaves a newborn shark with `initialSharkEnergy` in its previous cell, and resets its own breed age to `0`

#### Scenario: S-WSE-05-03 Shark moves to empty cell when no fish adjacent
- **WHEN** a surviving shark has no adjacent fish and at least one adjacent empty cell
- **THEN** the shark moves to a randomly selected adjacent empty cell

### Requirement: WSE-06 Extinction Status and Rolling Population History
The simulation SHALL detect extinction at the end of each chronon, reporting `Sharks extinct`, `Fish extinct`, or `Ecosystem collapsed` (when both reach zero in the same chronon), and SHALL record one fish/shark population sample per chronon into a rolling history buffer of up to `500` chronons.

#### Scenario: S-WSE-06-01 Terminal extinction states
- **WHEN** fish count reaches `0` while sharks remain, sharks reach `0` while fish remain, or both reach `0` in the same chronon
- **THEN** the simulation reports `Fish extinct`, `Sharks extinct`, or `Ecosystem collapsed` respectively

#### Scenario: S-WSE-06-02 Rolling 500-chronon history window
- **WHEN** the simulation advances past `500` chronons
- **THEN** the population history retains only the most recent `500` chronon samples
