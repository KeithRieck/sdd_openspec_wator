/**
 * Startup Phaser scene for the Wa-Tor web app (PRD AC #1, #2).
 *
 * Immediately transitions into `SimulationScene` so the app launches
 * directly into a running simulation with no landing or instruction screen.
 */
export default class BootScene extends Phaser.Scene {
    /**
     * Create the BootScene.
     */
    constructor() {
        super({ key: 'BootScene' });
    }

    /**
     * Launch the main simulation scene immediately (PRD AC #1).
     */
    create() {
        this.scene.start('SimulationScene');
    }
}
