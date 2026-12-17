import BootScene from './scenes/BootScene.js';
import SimulationScene from './scenes/SimulationScene.js';

/**
 * Application entry point (R1, R2).
 *
 * Creates the Phaser game owning the full browser window and starts
 * directly in a running simulation at 10x speed. Registers the
 * service worker for lightweight PWA support when available (R21).
 */
const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0b2236',
    scale: {
        mode: Phaser.Scale.RESIZE,
        width: '100%',
        height: '100%'
    },
    scene: [BootScene, SimulationScene],
    fps: {
        target: 60
    }
};

new Phaser.Game(config);

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {
            // PWA caching is best-effort (R21, AC 57); the app runs without it.
        });
    });
}
