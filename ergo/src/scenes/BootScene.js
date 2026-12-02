/**
 * Minimal boot scene. The simulation has no external assets to preload
 * (rendering uses Phaser Graphics, creatures are drawn as circles), so this
 * scene immediately hands off to the simulation scene.
 *
 * Traces to: app-shell 1, simulation-controls 1
 */
export class BootScene extends Phaser.Scene {
    /**
     * Create the boot scene and start the simulation scene.
     */
    constructor() {
        super({ key: 'BootScene' });
    }

    /**
     * Transition straight into the running simulation.
     */
    create() {
        this.scene.start('SimulationScene');
    }
}