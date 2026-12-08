import CONFIG from './config.js';
import BootScene from './scenes/BootScene.js';
import SimulationScene from './scenes/SimulationScene.js';

/**
 * Application entry point.
 *
 * Configures Phaser 4 to own the entire browser viewport using RESIZE scaling
 * and launches BootScene, which immediately starts SimulationScene (PRD AC #1, #5, #9).
 */
const gameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: CONFIG.COLORS.APP_BG_HEX,
    scale: {
        mode: Phaser.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
        autoCenter: Phaser.Scale.NO_CENTER
    },
    scene: [BootScene, SimulationScene]
};

new Phaser.Game(gameConfig);
