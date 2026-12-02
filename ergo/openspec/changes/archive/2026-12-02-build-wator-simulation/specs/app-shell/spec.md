# Spec Delta: app-shell

## Purpose

The app-shell capability covers everything needed to deliver the simulation as
a static, installable web app: the file layout, the CDN-loaded framework
entry point, programmer-editable constants, documentation conventions, and
the manifest/service-worker PWA layer.

## ADDED Requirements

### Requirement: 1. Static file layout

The project SHALL include `index.html`, `src/main.js`, `src/config.js`,
`src/simulation/WatorSimulation.js`, `src/scenes/BootScene.js`,
`src/scenes/SimulationScene.js`, `sw.js`, `manifest.webmanifest`, and an
`assets/` directory for PWA assets.

#### Scenario: 1.1 Required files exist
- **WHEN** the shipped project is inspected
- **THEN** every listed file is present and the app loads from `index.html`
  without any build step

### Requirement: 2. CDN Phaser and ES modules

`index.html` SHALL load Phaser version 4.x from a CDN script tag and SHALL
load the application through ES2020 JavaScript modules.

#### Scenario: 2.1 Phaser from CDN
- **WHEN** `index.html` is parsed
- **THEN** it contains a script tag referencing the Phaser 4.1.0 CDN URL and a
  module script that loads the app entry point

### Requirement: 3. No runtime toolchain

The shipped runtime SHALL require no Node.js dependency, no build tooling, no
TypeScript, no framework beyond Phaser, and no backend service.

#### Scenario: 3.1 Served as plain static files
- **WHEN** the project directory is served by any static file server
- **THEN** the app runs without a compile, transpile, or server-side step

### Requirement: 4. Centralized editable constants

Grid dimensions, population densities, breed times, shark energy values,
colors, speed options, and history length SHALL be defined as code constants
in one configuration module that a programmer can change without touching
simulation or rendering logic.

#### Scenario: 4.1 Change a model parameter
- **WHEN** a programmer edits a constant such as fish breed time or shark
  energy gain in the configuration module
- **THEN** the simulation uses the new value on the next load with no other
  code changes

### Requirement: 5. JSDoc documentation conventions

Every class SHALL have a JSDoc documentation comment, and every static method
and every public method longer than 8 lines SHALL have a JSDoc documentation
comment.

#### Scenario: 5.1 Class documentation present
- **WHEN** any class definition in the source is inspected
- **THEN** it is preceded by a JSDoc comment describing its responsibility

### Requirement: 6. Web app manifest

The app SHALL provide a `manifest.webmanifest` declaring the app name, icons,
display mode, and theme/background colors, with icon artwork that uses green
and blue circles suggesting fish and sharks, and SHALL include 192px and 512px
icons.

#### Scenario: 6.1 Manifest is linked and complete
- **WHEN** `index.html` and the manifest are inspected
- **THEN** the manifest is linked from the page and declares the name, a
  standalone display mode, and 192px and 512px icon entries

### Requirement: 7. Service worker caching

The app SHALL register a service worker that caches the app shell and
same-origin assets so that, once the Phaser CDN script has been successfully
loaded and cached, the app can run offline.

#### Scenario: 7.1 Offline after first load
- **WHEN** a user loads the app once with network access and then revisits with
  the network disabled
- **THEN** the app shell and same-origin assets are served from the cache and
  the simulation runs

#### Scenario: 7.2 First load depends on network
- **WHEN** the app is loaded for the first time with the network disabled
- **THEN** the app is not required to run, because the CDN Phaser script has
  never been cached

### Requirement: 8. Subpath-safe deployment

The app SHALL use relative URLs for the manifest, service worker, module
entry, and asset references so that it can be deployed from a repository
subpath.

#### Scenario: 8.1 Hosted under a subpath
- **WHEN** the app is served from a URL such as
  `https://example.test/project/index.html`
- **THEN** the module entry, manifest, service worker, and icons all resolve
  relative to that subpath and the app runs
