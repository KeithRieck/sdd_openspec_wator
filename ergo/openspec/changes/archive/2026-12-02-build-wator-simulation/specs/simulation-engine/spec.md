# Spec Delta: simulation-engine

## Purpose

The simulation-engine capability is the framework-independent Wa-Tor model: a
toroidal grid of cells occupied by entity objects, advanced one chronon at a
time with randomized turn order. It owns every rule of fish and shark behavior
and must run without any rendering framework.

## ADDED Requirements

### Requirement: 1. Framework-independent simulation

The simulation SHALL implement all Wa-Tor rules without referencing any
rendering framework API or scene object.

#### Scenario: 1.1 Engine runs standalone
- **WHEN** the simulation modules are loaded in a plain JavaScript environment
  with no rendering framework present
- **THEN** a simulation can be created, initialized, and advanced by chronons
  using only the engine's own API

### Requirement: 2. Toroidal rectangular grid

The simulation SHALL represent the world as a rectangular grid whose column
count and row count come from code constants defaulting to 100 columns and 70
rows, and whose edges wrap so every cell has exactly four orthogonal neighbors.

#### Scenario: 2.1 Default dimensions
- **WHEN** a simulation is initialized with default constants
- **THEN** the world contains 100 x 70 = 7000 cells

#### Scenario: 2.2 North edge wraps to south
- **WHEN** the neighbors of a cell in the top row are requested
- **THEN** the north neighbor is the cell in the bottom row of the same column

#### Scenario: 2.3 East edge wraps to west
- **WHEN** the neighbors of a cell in the rightmost column are requested
- **THEN** the east neighbor is the cell in the leftmost column of the same row

### Requirement: 3. Orthogonal neighbors only

Movement and adjacency evaluation SHALL consider only the four orthogonal
directions north, east, south, and west; diagonal cells SHALL NOT be considered
adjacent.

#### Scenario: 3.1 Diagonal cells are not neighbors
- **WHEN** the adjacent cells of a cell are requested
- **THEN** exactly four cells are returned and none of them is diagonally
  adjacent to the origin cell

### Requirement: 4. Random population at initialization

When initialized, the simulation SHALL randomly populate the grid using code
constants for fish density (default 30%) and shark density (default 5%), with
no cell holding more than one entity and no two entities sharing a cell.

#### Scenario: 4.1 Default population counts
- **WHEN** a 100 x 70 world is initialized with default densities
- **THEN** exactly 2100 fish and exactly 350 sharks occupy distinct cells and
  all remaining cells are empty

### Requirement: 5. Single random-number source

Every random decision in the simulation, including initialization placement,
movement selection, and turn-order shuffling, SHALL be drawn from one shared
random-number generator. The simulation SHALL NOT call `Math.random()` from
more than one location.

#### Scenario: 5.1 Deterministic substitution
- **WHEN** the single generator is replaced with a deterministic stub
- **THEN** all random outcomes in the simulation, including initial placement,
  movement choices, and turn order, are fully determined by that stub

### Requirement: 6. Chronon turn order snapshot

At the start of each chronon the simulation SHALL collect the identifiers of
all currently living entities, randomize their order, and allow each surviving
entity to act at most once during that chronon.

#### Scenario: 6.1 Every living entity acts once
- **WHEN** a chronon begins with N living entities
- **THEN** the turn order is a permutation of exactly those N identifiers

#### Scenario: 6.2 Newborns wait until the next chronon
- **WHEN** an entity is born during the current chronon
- **THEN** that entity does not act until the following chronon

#### Scenario: 6.3 Dead entities are skipped
- **WHEN** an entity dies or is eaten before its turn in the current chronon
- **THEN** that entity is skipped when its position in the turn order is reached

### Requirement: 7. Entity object model

The simulation state SHALL consist of a flat grid array with one slot per cell
plus entity objects that are instances of classes extending a common `Entity`
base class. Each entity SHALL carry a unique identifier, a position, and a
breed age; shark entities SHALL additionally carry an energy value.

#### Scenario: 7.1 Grid slots hold IDs or an empty marker
- **WHEN** the grid array is inspected
- **THEN** each slot contains either the identifier of the occupying entity or
  an empty marker

#### Scenario: 7.2 Position is a grid index
- **WHEN** an entity's position is inspected
- **THEN** it is the flat grid array index of the cell the entity occupies

#### Scenario: 7.3 Grid and entities stay consistent
- **WHEN** any entity moves, is born, or dies
- **THEN** the grid slot of the affected cell and the entity's stored position
  agree, so the identifier in a cell always matches the entity occupying it

#### Scenario: 7.4 Shared behavior lives on the base class
- **WHEN** the `Entity` base class is inspected
- **THEN** it exposes the shared position, breed age, and breeding-readiness
  behavior used by both fish and sharks

#### Scenario: 7.5 Each species decides its own action
- **WHEN** a fish and a shark are each asked to act during a chronon
- **THEN** each instance executes behavior defined by its own class

### Requirement: 8. Fish movement

When a fish acts and at least one adjacent cell is empty, the simulation SHALL
move the fish to a randomly selected adjacent empty cell. If no adjacent cell
is empty, the fish SHALL NOT move.

#### Scenario: 8.1 Fish moves to an empty neighbor
- **WHEN** a fish acts with two adjacent empty cells and two adjacent occupied
  cells
- **THEN** the fish moves to one of the two empty cells and its former cell
  becomes empty

#### Scenario: 8.2 Surrounded fish stays put
- **WHEN** a fish acts with no adjacent empty cell
- **THEN** the fish remains in its current cell

### Requirement: 9. Fish reproduction

A fish that is breeding-ready and successfully moves SHALL leave a new fish in
its previous cell and SHALL have its own breed timer reset to zero. A
breeding-ready fish that cannot move SHALL have its breed timer reset to zero.
A fish that is not breeding-ready and cannot move SHALL keep its breed timer
advancing.

#### Scenario: 9.1 Breeding fish leaves offspring behind
- **WHEN** a breeding-ready fish moves to an adjacent empty cell
- **THEN** a new fish occupies the cell the parent left, and the parent's breed
  timer is 0

#### Scenario: 9.2 Breeding fish blocked from moving
- **WHEN** a breeding-ready fish has no adjacent empty cell
- **THEN** no offspring is created and the fish's breed timer is 0

#### Scenario: 9.3 Non-breeding fish blocked from moving
- **WHEN** a fish that is not breeding-ready has no adjacent empty cell
- **THEN** no offspring is created and the fish's breed timer continues to
  advance

### Requirement: 10. Shark energy cost and starvation

When a shark acts, the simulation SHALL first decrement the shark's energy by
the configured per-chronon cost (default 1). If the shark's energy reaches 0 or
below, the simulation SHALL remove the shark immediately without moving or
eating.

#### Scenario: 10.1 Shark starves before acting
- **WHEN** a shark with 1 energy acts
- **THEN** the shark is removed from the grid and the entity set, and no
  movement or feeding occurs

#### Scenario: 10.2 Shark survives the energy cost
- **WHEN** a shark with 5 energy acts
- **THEN** its energy becomes 4 before movement or feeding is resolved

### Requirement: 11. Shark hunting and feeding

If a shark survives the energy decrement and at least one adjacent cell holds a
fish, the simulation SHALL move the shark to a randomly selected adjacent fish
cell, remove the eaten fish, and add the configured energy gain (default 3) to
the shark's energy.

#### Scenario: 11.1 Shark eats an adjacent fish
- **WHEN** a shark with 4 energy acts with exactly one adjacent fish
- **THEN** the shark occupies the fish's cell, the fish is removed, and the
  shark's energy is 7

#### Scenario: 11.2 Shark prefers fish over empty cells
- **WHEN** a shark acts with both adjacent fish and adjacent empty cells
- **THEN** the shark moves onto a fish cell, not an empty cell

### Requirement: 12. Shark movement without prey

If a shark survives the energy decrement and no adjacent cell holds a fish, the
shark SHALL move to a randomly selected adjacent empty cell. If no adjacent
cell is empty, the shark SHALL NOT move.

#### Scenario: 12.1 Shark moves to an empty neighbor
- **WHEN** a shark acts with no adjacent fish and at least one adjacent empty
  cell
- **THEN** the shark moves to one of the empty cells

#### Scenario: 12.2 Trapped shark stays put
- **WHEN** a shark acts with no adjacent fish and no adjacent empty cell
- **THEN** the shark remains in its current cell

### Requirement: 13. Shark reproduction

A breeding-ready shark that successfully moves, including a move onto a fish
cell, SHALL leave a newborn shark in its previous cell and SHALL have its own
breed timer reset to zero. A breeding-ready shark that cannot move SHALL have
its breed timer reset to zero. A shark that is not breeding-ready and cannot
move SHALL keep its breed timer advancing.

#### Scenario: 13.1 Breeding shark leaves offspring behind
- **WHEN** a breeding-ready shark moves to an adjacent empty cell
- **THEN** a newborn shark occupies the cell the parent left and the parent's
  breed timer is 0

#### Scenario: 13.2 Eating counts as a successful move
- **WHEN** a breeding-ready shark moves onto an adjacent fish cell
- **THEN** a newborn shark occupies the cell the parent left and the parent's
  breed timer is 0

#### Scenario: 13.3 Breeding shark blocked from moving
- **WHEN** a breeding-ready shark has no adjacent fish and no adjacent empty
  cell
- **THEN** no offspring is created and the shark's breed timer is 0

#### Scenario: 13.4 Non-breeding shark blocked from moving
- **WHEN** a shark that is not breeding-ready cannot move
- **THEN** no offspring is created and the shark's breed timer continues to
  advance

### Requirement: 14. Newborn shark energy

A newborn shark SHALL start with the configured initial shark energy (default
5), regardless of the parent's energy at the moment of reproduction.

#### Scenario: 14.1 Offspring energy is the initial value
- **WHEN** a shark with 12 energy reproduces
- **THEN** the newborn shark's energy is 5 and the parent's energy is unchanged
  apart from its own costs and gains

### Requirement: 15. Population statistics and history samples

The simulation SHALL expose the current chronon number, the current fish count,
and the current shark count, and SHALL record one population sample per
advanced chronon.

#### Scenario: 15.1 Counts after a chronon
- **WHEN** a chronon completes
- **THEN** the exposed chronon number has advanced by 1 and the exposed fish
  and shark counts match the living entities in the world

#### Scenario: 15.2 One sample per chronon
- **WHEN** 10 chronons have completed
- **THEN** exactly 10 new population samples have been recorded, one per chronon

### Requirement: 16. Extinction detection

When either population reaches zero, the simulation SHALL report a terminal
extinction state and SHALL stop advancing until it is reset. The reported
state SHALL distinguish sharks-extinct, fish-extinct, and total ecosystem
collapse.

#### Scenario: 16.1 Sharks extinct
- **WHEN** the shark count reaches 0 while fish remain
- **THEN** the simulation reports the terminal state "Sharks extinct"

#### Scenario: 16.2 Fish extinct
- **WHEN** the fish count reaches 0 while sharks remain
- **THEN** the simulation reports the terminal state "Fish extinct"

#### Scenario: 16.3 Ecosystem collapsed
- **WHEN** the fish count and the shark count both reach 0 in the same chronon
- **THEN** the simulation reports the terminal state "Ecosystem collapsed"

#### Scenario: 16.4 Terminal simulation does not advance
- **WHEN** the simulation is in a terminal extinction state
- **THEN** further requests to advance a chronon leave the world unchanged
