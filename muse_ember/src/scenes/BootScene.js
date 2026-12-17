/**
 * Boot scene that immediately starts the simulation scene (R1, AC 1).
 *
 * There are no assets to preload because all rendering uses Phaser
 * `Graphics` drawing (R13). The app therefore starts directly in a
 * running simulation with no landing or instruction screen.
 */
export default class BootScene extends Phaser.Scene {
    /**
     * Create the boot scene and start the simulation scene.
     */
    constructor() {
        super('BootScene');
    }

    /**
     * Start the simulation scene immediately (R1).
     */
    create() {
        this.scene.start('SimulationScene');
    }
}
