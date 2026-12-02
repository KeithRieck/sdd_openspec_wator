# Spec Delta: world-rendering

## Purpose

The world-rendering capability presents the simulation through a Phaser-native
scene: the water world, abstract creature circles, the population stats panel,
and the responsive layout that keeps the world legible from wide desktop
windows down to tablet viewports.

## ADDED Requirements

### Requirement: 1. Phaser-native full-window rendering

The system SHALL render the entire application window, including the world,
statistics, and controls, through Phaser scene rendering and input, with no
HTML or DOM controls layered over the Phaser canvas.

#### Scenario: 1.1 No DOM controls
- **WHEN** the running app's page is inspected
- **THEN** the only interactive surface is the Phaser canvas; no HTML buttons,
  inputs, or overlays are present

#### Scenario: 1.2 Phaser owns the window
- **WHEN** the app loads
- **THEN** the Phaser game scales to fill the browser window

### Requirement: 2. Abstract circle creatures on water

The world SHALL be drawn as a water background with fish and sharks rendered
as abstract filled circles and no grid lines. Fish SHALL be green and sharks
SHALL be blue, with sharks slightly larger than fish. Empty cells SHALL show
only the water background.

#### Scenario: 2.1 Fish and shark appearance
- **WHEN** the world is rendered with fish and sharks present
- **THEN** each fish is a green circle, each shark is a slightly larger blue
  circle, and no grid lines are drawn

#### Scenario: 2.2 Empty water
- **WHEN** a cell is empty
- **THEN** that cell shows the water background color

### Requirement: 3. Graphics-only drawing

All rendering, including creatures, panels, buttons, and the history chart,
SHALL use Phaser `Graphics` drawing; per-cell sprites SHALL NOT be used.

#### Scenario: 3.1 No sprites in the scene
- **WHEN** the running scene's display list is inspected
- **THEN** it contains no per-cell sprite objects for creatures

### Requirement: 4. Immediate state updates

When the world advances by one or more chronons, the renderer SHALL show the
resulting state immediately, without per-cell movement animation or
interpolation.

#### Scenario: 4.1 Step shows the new state at once
- **WHEN** the simulation advances one chronon
- **THEN** the next rendered frame shows every creature in its new cell with no
  transitional motion

### Requirement: 5. Responsive world scaling and centering

The world display SHALL preserve the logical grid's aspect ratio, scale to fit
the available region, and remain centered within that region. Changing the
grid dimension constants in code SHALL require no UI changes to scale and
center the world.

#### Scenario: 5.1 Grid constants changed
- **WHEN** a programmer changes the grid width or height constant and reloads
- **THEN** the world renders at the new dimensions, scaled and centered in the
  same layout regions

#### Scenario: 5.2 Browser resize
- **WHEN** the browser window is resized
- **THEN** the layout and rendering scale are recomputed without changing the
  simulation's grid dimensions or state

### Requirement: 6. Wide layout regions

On a wide window the layout SHALL place the population stats panel on the left
of the world, the world in the center, and the controls on the right.

#### Scenario: 6.1 Wide window arrangement
- **WHEN** the app is viewed in a window at least 920 CSS pixels wide
- **THEN** stats appear to the left of the world and controls to the right of
  the world

### Requirement: 7. Compact layout reflow

On a narrow window the layout SHALL reflow the stats, world, and controls while
preserving the world's aspect ratio and keeping every control usable.

#### Scenario: 7.1 Tablet viewport
- **WHEN** the app is viewed at 744 x 1133 CSS pixels
- **THEN** all stats, world, and controls are visible and usable, and the world
  keeps its aspect ratio

### Requirement: 8. Population stats panel

The stats panel SHALL display Chronon, Fish, Sharks, and Status. The Chronon,
Fish, and Sharks values SHALL match the simulation state, and the Fish and
Sharks values SHALL use the same green and blue colors as the creatures.

#### Scenario: 8.1 Stats track the simulation
- **WHEN** the simulation has run for 42 chronons with 1800 fish and 120 sharks
- **THEN** the stats panel shows Chronon 42, Fish 1800, Sharks 120

#### Scenario: 8.2 Running status
- **WHEN** the simulation is running and not terminal
- **THEN** the Status value reads "Running"

#### Scenario: 8.3 Paused status
- **WHEN** the simulation is paused and not terminal
- **THEN** the Status value reads "Paused"

#### Scenario: 8.4 Terminal status
- **WHEN** the simulation has reached a terminal extinction state
- **THEN** the Status value reads the terminal message supplied by the
  simulation, such as "Sharks extinct"
