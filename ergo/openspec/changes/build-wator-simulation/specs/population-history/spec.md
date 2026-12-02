# Spec Delta: population-history

## Purpose

The population-history capability records the fish and shark populations over
time and presents them as a rolling line chart along the bottom of the window,
so a user can see predator-prey trends at a glance.

## ADDED Requirements

### Requirement: 1. Rolling per-chronon samples

The system SHALL record one population sample per chronon, each containing the
fish count and the shark count, retained over a rolling window of the most
recent 500 chronons.

#### Scenario: 1.1 One sample per chronon
- **WHEN** 20 chronons have completed
- **THEN** 20 samples exist in chronological order

#### Scenario: 1.2 Window rolls at capacity
- **WHEN** 501 chronons have completed
- **THEN** exactly 500 samples are retained and the oldest retained sample is
  the one recorded for chronon 2

### Requirement: 2. Chart placement

The system SHALL render the population history chart horizontally across the
bottom of the window.

#### Scenario: 2.1 Chart spans the bottom
- **WHEN** the app is rendered in any supported layout
- **THEN** the history chart occupies a horizontal band along the bottom edge
  of the window

### Requirement: 3. Fish and shark lines

The chart SHALL draw the fish population line in the same green used for fish
in the world and stats, and the shark population line in the same blue used
for sharks.

#### Scenario: 3.1 Line colors match the world
- **WHEN** the chart is rendered with both populations present
- **THEN** the fish line uses the configured fish color and the shark line
  uses the configured shark color

### Requirement: 4. No chart text

The chart SHALL NOT display titles, axis labels, legends, or other text.

#### Scenario: 4.1 Label-free chart
- **WHEN** the chart is rendered
- **THEN** no title, tick label, legend, or annotation text appears within the
  chart region

### Requirement: 5. Chart reflects resets

When the simulation is reset, the chart SHALL discard all previously recorded
samples and begin recording the new run from its first chronon.

#### Scenario: 5.1 Reset clears the chart
- **WHEN** the user activates Reset
- **THEN** the chart shows no history from the previous run and accumulates
  samples only from the new run
