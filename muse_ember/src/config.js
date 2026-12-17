/**
 * Central programmer-editable configuration for the Wa-Tor simulation.
 *
 * All model parameters live here so a programmer can change grid size,
 * densities, breeding times, shark energy values, colors, and speed
 * options in code without touching UI code (R20, AC 53).
 */

/** Frozen application configuration. */
export const CONFIG = Object.freeze({
    // Grid dimensions (R4, AC 6)
    gridWidth: 100,
    gridHeight: 70,

    // Initial densities as fractions of total cells (R4, AC 7)
    fishDensity: 0.30,
    sharkDensity: 0.05,

    // Breeding times in chronons (R7, R9)
    fishBreedTime: 3,
    sharkBreedTime: 25,

    // Shark energy model (R8, R9)
    initialSharkEnergy: 5,
    sharkEnergyGain: 3,
    sharkEnergyCostPerChronon: 1,

    // Playback speeds in chronons per second (R18, AC 48)
    speeds: Object.freeze([1, 5, 10, 30, 60]),
    defaultSpeed: 10,

    // Rolling population history window in chronons (R17, AC 45)
    historyWindow: 500,

    // Colors as Phaser 0xRRGGBB integers (R13, R17)
    colors: Object.freeze({
        water: 0x0b2236,
        fish: 0x3ddc84,
        shark: 0x4aa3ff,
        chartBackground: 0x081a2b,
        panelBackground: 0x0e2a44,
        text: '#e0e0e0'
    })
});

/** Marker stored in a grid slot with no occupying entity (R10, AC 27a). */
export const EMPTY = -1;
