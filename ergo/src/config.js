/**
 * Centralized programmer-editable configuration constants for the Wa-Tor simulation,
 * Phaser rendering palette, playback speeds, and responsive layout geometry.
 *
 * Traces to: app-shell 4, world-rendering 6-7, simulation-controls 2-3,
 * simulation-engine 2, population-history 1
 */

export const SIMULATION_CONFIG = Object.freeze({
    gridWidth: 100,
    gridHeight: 70,
    fishDensity: 0.30,
    sharkDensity: 0.05,
    fishBreedTime: 3,
    sharkBreedTime: 25,
    initialSharkEnergy: 5,
    sharkEnergyGain: 3,
    sharkEnergyCostPerChronon: 1,
    historyLength: 500
});

export const SPEED_CONFIG = Object.freeze({
    options: Object.freeze([1, 5, 10, 30, 60]),
    defaultSpeed: 10,
    maxFrameDeltaMs: 100
});

export const COLOR_CONFIG = Object.freeze({
    appBackgroundHex: '#07131d',
    appBackground: 0x07131d,
    waterBackground: 0x0b2236,
    worldBorder: 0x1d4666,
    panelBackground: 0x0d2133,
    panelBorder: 0x1f496b,
    fish: 0x3ddc84,
    fishHex: '#3ddc84',
    shark: 0x4aa3ff,
    sharkHex: '#4aa3ff',
    textPrimary: '#e6f1fa',
    textMuted: '#8fb0c9',
    statusRunning: '#3ddc84',
    statusPaused: '#f5c451',
    statusTerminal: '#ff6b6b',
    buttonBg: 0x13324d,
    buttonHover: 0x1b466b,
    buttonActive: 0x266396,
    buttonDisabled: 0x0b1c2c,
    buttonBorder: 0x2e6491,
    buttonBorderActive: 0x70b8ff,
    chartBackground: 0x091a29,
    chartBorder: 0x1f496b,
    chartGridLine: 0x12304a
});

export const RENDER_CONFIG = Object.freeze({
    fishRadiusRatio: 0.34,
    sharkRadiusRatio: 0.44,
    minChartScaleFloor: 10,
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
});

export const LAYOUT_CONFIG = Object.freeze({
    padding: 14,
    gap: 12,
    wideMinWidth: 920,
    sidePanelMinWidth: 190,
    sidePanelMaxWidth: 230,
    chartHeightWide: 135,
    chartHeightCompact: 115,
    compactControlsMinHeight: 220
});
