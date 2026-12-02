import { COLOR_CONFIG } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { SimulationScene } from './scenes/SimulationScene.js';

/**
 * Application entry point creating the full-window Phaser 4 `Game` instance
 * using `Phaser.Scale.RESIZE` for responsive desktop and tablet viewports.
 *
 * Traces to: PUI-01, PUI-03, PWA-01
 */
const gameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: COLOR_CONFIG.appBackgroundHex,
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
        width: window.innerWidth,
        height: window.innerHeight
    },
    scene: [BootScene, SimulationScene]
};

new Phaser.Game(gameConfig);
