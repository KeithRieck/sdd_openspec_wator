# phaser-simulation-ui Specification

## Purpose

Defines the Phaser 4.x full-window rendering, Graphics-based world and chart drawing, responsive wide/tablet layout, live statistics display, and simulation playback/speed controls.

## Requirements

### Requirement: PUI-01 Immediate Running Launch and Phaser-Native Window Ownership
When the application launches, it SHALL enter directly into a running Wa-Tor simulation at `10x` speed with no landing page or instruction screen, rendering and handling all user input exclusively through Phaser 4.x scenes without DOM control overlays or keyboard shortcuts.

#### Scenario: S-PUI-01-01 Direct simulation launch
- **WHEN** the browser opens the application
- **THEN** the simulation starts immediately in the `Running` state at `10x` speed using Phaser-native rendering and pointer input

### Requirement: PUI-02 Graphics-Based World Rendering
The world display SHALL render empty water as the background and draw fish as green circles and sharks as slightly larger blue circles using Phaser `Graphics` drawing, with no grid lines, creature sprites, or per-cell movement animation.

#### Scenario: S-PUI-02-01 Immediate chronon redraw without grid lines
- **WHEN** the simulation advances by one or more chronons
- **THEN** the world `Graphics` layer clears and redraws all current fish and shark circles at their updated positions with no grid lines or tweened movement

### Requirement: PUI-03 Responsive Wide and Tablet Layout
On wide browser viewports, the scene SHALL place population stats on the left, the world in the center, controls on the right, and the population history chart across the bottom; on tablet (`744 x 1133` minimum) or narrow viewports and on browser resize, the scene SHALL reflow while preserving the world's grid aspect ratio and keeping all controls usable without altering grid dimensions.

#### Scenario: S-PUI-03-01 Wide viewport layout
- **WHEN** the viewport is wide enough for horizontal flanking panels
- **THEN** stats appear left of the world, controls appear right of the world, and the history chart spans the bottom

#### Scenario: S-PUI-03-02 Resize and narrow viewport reflow
- **WHEN** the browser window resizes or has a narrow/tablet aspect ratio
- **THEN** the layout recomputes panel bounds and world scale while preserving the `100:70` (or configured `width:height`) world aspect ratio and keeping simulation grid dimensions unchanged

### Requirement: PUI-04 Population Stats and Status Display
The stats panel SHALL display Chronon count, Fish count, Sharks count, and Status (`Running`, `Paused`, `Sharks extinct`, `Fish extinct`, or `Ecosystem collapsed`) on the left side of the main world display in wide viewports.

#### Scenario: S-PUI-04-01 Live stats and terminal status updates
- **WHEN** the simulation advances, pauses, or reaches an extinction state
- **THEN** the stats panel updates Chronon, Fish, Sharks, and Status immediately

### Requirement: PUI-05 Speed and Action Controls
The control panel SHALL display speed buttons `1x`, `5x`, `10x`, `30x`, and `60x` in one horizontal row, and SHALL display only `Play`/`Pause`, `Step`, and `Reset` action buttons on separate rows; `Step` SHALL be disabled while running, `Play` SHALL be disabled when terminal, speed changes SHALL apply immediately without resuming a paused run, and `Reset` SHALL create a new random world at chronon `0`, clear history and terminal status, and resume running at the selected speed.

#### Scenario: S-PUI-05-01 Pause, Step, and Speed interaction
- **WHEN** the user pauses the simulation, changes speed to `30x`, and clicks `Step`
- **THEN** the simulation remains paused after changing speed, advances exactly one chronon on `Step`, and updates stats, world, and chart

#### Scenario: S-PUI-05-02 Terminal Play lock and Reset recovery
- **WHEN** the simulation reaches an extinction state and the user clicks `Reset`
- **THEN** `Play` remains disabled while terminal, and `Reset` generates a fresh world at chronon `0`, clears population history, sets status to `Running`, and resumes at the selected speed

### Requirement: PUI-06 Dynamic-Scaled Label-Free Population History Chart
The population history chart SHALL render horizontally across the bottom of the window using the same green and blue colors as the world and stats, plotting the rolling `500`-chronon fish and shark counts scaled dynamically to the maximum count in the current window, with no chart titles or text labels.

#### Scenario: S-PUI-06-01 Dynamic Y-axis chart rendering without labels
- **WHEN** population history samples are rendered
- **THEN** fish and shark polylines are drawn in green and blue scaled to the current rolling window maximum with zero title or axis label text

### Requirement: PUI-07 Frame-Driven Chronon Pacing
The scene update loop SHALL advance the simulation at the selected chronons-per-second rate during normal browser frames without special catch-up or hidden-tab time compensation.

#### Scenario: S-PUI-07-01 Normal frame pacing
- **WHEN** the browser tab resumes after being hidden or throttled
- **THEN** the scene caps or skips elapsed catch-up rather than bursting through missed chronons
