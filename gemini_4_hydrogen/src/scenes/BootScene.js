/**
 * Initial Phaser boot scene that immediately transitions into the running
 * Wa-Tor simulation scene with no landing page or instruction screen.
 *
 * Traces to: PUI-01, PWA-01
 */
export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    create() {
        this.scene.start('SimulationScene');
    }
}
