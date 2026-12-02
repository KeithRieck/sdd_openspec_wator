# Spec Delta: simulation-controls

## Purpose

The simulation-controls capability defines how the user starts, pauses,
steps, resets, and paces the simulation, and how the app turns Phaser update
frames into discrete chronons at the selected speed.

## ADDED Requirements

### Requirement: 1. Auto-start at 10x

When the app launches, the system SHALL start a running simulation
immediately at 10x speed, with no landing page or instruction screen.

#### Scenario: 1.1 Launch goes straight to a running world
- **WHEN** the app finishes loading
- **THEN** a populated world is already advancing at 10 chronons per second and
  no start screen is shown

### Requirement: 2. Control placement and grouping

The system SHALL place controls on the right side of the world in the wide
layout, show the speed choices 1x, 5x, 10x, 30x, and 60x as buttons in one
horizontal row, and show only the action buttons Play/Pause, Step, and Reset
with each action button on its own row.

#### Scenario: 2.1 Speed row
- **WHEN** the controls are rendered
- **THEN** five speed buttons labeled 1x, 5x, 10x, 30x, and 60x appear together
  in one horizontal row

#### Scenario: 2.2 Action rows
- **WHEN** the controls are rendered
- **THEN** Play/Pause, Step, and Reset each occupy their own row and no other
  action controls are shown

### Requirement: 3. Speed selection

The system SHALL allow the user to select any supported speed while running or
paused, SHALL indicate which speed is selected, and SHALL apply a new speed to
subsequent chronon pacing without restarting the world.

#### Scenario: 3.1 Change speed while running
- **WHEN** the simulation is running at 10x and the user selects 60x
- **THEN** subsequent chronons are paced at 60 per second and the world state is
  unchanged by the switch itself

#### Scenario: 3.2 Change speed while paused
- **WHEN** the simulation is paused and the user selects 5x
- **THEN** 5x becomes the selected speed and the simulation remains paused

### Requirement: 4. Play and pause

The Play/Pause control SHALL pause a running simulation and resume a paused
simulation. While the simulation is running, the Step control SHALL be
disabled.

#### Scenario: 4.1 Pause a running simulation
- **WHEN** the user activates Play/Pause while running
- **THEN** the simulation stops advancing and Step becomes enabled

#### Scenario: 4.2 Resume a paused simulation
- **WHEN** the user activates Play/Pause while paused
- **THEN** the simulation resumes advancing at the selected speed

#### Scenario: 4.3 Step disabled while running
- **WHEN** the simulation is running
- **THEN** the Step control is disabled and cannot advance the world

### Requirement: 5. Single-step while paused

While the simulation is paused, activating Step SHALL advance the world by
exactly one chronon and leave the simulation paused.

#### Scenario: 5.1 Step advances one chronon
- **WHEN** the simulation is paused at chronon 10 and the user activates Step
- **THEN** the chronon becomes 11 and the simulation remains paused

### Requirement: 6. Reset

Activating Reset SHALL create a new randomly populated world, set the chronon
to 0, clear any extinction status, clear the population history, and resume
running at the currently selected speed.

#### Scenario: 6.1 Reset from a paused mid-run
- **WHEN** the user activates Reset while paused at chronon 200
- **THEN** a new random world appears, the chronon is 0, the history is empty,
  and the simulation is running at the selected speed

#### Scenario: 6.2 Reset from a terminal state
- **WHEN** the user activates Reset after an extinction
- **THEN** the terminal status is cleared, Play is re-enabled, and a new world
  runs at the selected speed

### Requirement: 7. Terminal state locks playback

While the simulation is in a terminal extinction state, the system SHALL keep
Play disabled and SHALL require Reset to start another run. Step SHALL NOT
advance a terminal world.

#### Scenario: 7.1 Play disabled after extinction
- **WHEN** the simulation reaches a terminal extinction state
- **THEN** the simulation auto-pauses, Play is disabled, and only Reset can
  start a new run

### Requirement: 8. Chronon pacing from update frames

While running, the system SHALL advance the simulation according to the
selected chronons-per-second speed, driven by Phaser update frames, as
accurately as the browser allows.

#### Scenario: 8.1 Pacing at the selected speed
- **WHEN** the simulation runs at 10x for roughly ten seconds of real time
- **THEN** approximately 100 chronons have elapsed

#### Scenario: 8.2 One chronon per due tick
- **WHEN** a frame's accumulated time reaches one or more chronon intervals
- **THEN** the simulation advances by the due number of whole chronons before
  the frame is rendered

### Requirement: 9. No catch-up compensation

If the browser tab is hidden or throttled, the system SHALL NOT implement
special real-time preservation or catch-up compensation; a large frame gap
SHALL NOT trigger an unbounded burst of chronons.

#### Scenario: 9.1 Returning from a hidden tab
- **WHEN** the tab becomes visible after a long hidden period
- **THEN** the simulation resumes normal per-frame pacing rather than replaying
  all chronons that would have elapsed in real time
