/**
 * Central configuration constants for the Wa-Tor simulation and Phaser UI.
 *
 * Programmers can adjust grid dimensions, initial densities, breeding timers,
 * shark energy parameters, colors, and speed options here without modifying
 * simulation or UI layout code (PRD AC #6, #7, #8, #53).
 */

export const CONFIG = {
    // Grid dimensions (PRD AC #6)
    GRID_WIDTH: 100,
    GRID_HEIGHT: 70,

    // Initial population densities (PRD AC #7)
    FISH_DENSITY: 0.30,
    SHARK_DENSITY: 0.05,

    // Wa-Tor biological rules (PRD Assumptions & AC #14-#26)
    FISH_BREED_TIME: 3,
    SHARK_BREED_TIME: 25,
    INITIAL_SHARK_ENERGY: 5,
    SHARK_ENERGY_GAIN: 3,
    SHARK_ENERGY_COST_PER_CHRONON: 1,

    // Simulation speed options in chronons per second (PRD AC #1, #32)
    SPEED_OPTIONS: [1, 5, 10, 30, 60],
    DEFAULT_SPEED: 10,

    // Rolling population history window in chronons (PRD AC #45)
    HISTORY_LENGTH: 500,

    // Visual styling (PRD AC #28, #46, #53)
    COLORS: {
        APP_BG: 0x0b1929,
        APP_BG_HEX: '#0b1929',
        PANEL_BG: 0x10243a,
        PANEL_BORDER: 0x1e3a5f,
        WATER_BG: 0x071320,
        WATER_BORDER: 0x1e4976,
        CHART_BG: 0x081624,
        CHART_BORDER: 0x1e3a5f,
        FISH: 0x4caf50,
        FISH_HEX: '#4caf50',
        SHARK: 0x29b6f6,
        SHARK_HEX: '#29b6f6',
        TEXT_PRIMARY: '#e0e0e0',
        TEXT_MUTED: '#90a4ae',
        STATUS_RUNNING: '#81c784',
        STATUS_PAUSED: '#ffb74d',
        STATUS_TERMINAL: '#ef5350'
    },

    // Entity circle radius ratios relative to cell size (sharks slightly larger than fish)
    FISH_RADIUS_RATIO: 0.36,
    SHARK_RADIUS_RATIO: 0.45,

    // Layout breakpoint between wide and narrow/tablet layouts (PRD AC #51, #52)
    WIDE_LAYOUT_MIN_WIDTH: 900
};

export default CONFIG;
