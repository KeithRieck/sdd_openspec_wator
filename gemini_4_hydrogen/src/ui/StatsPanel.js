import { COLOR_CONFIG, RENDER_CONFIG } from '../config.js';
import { SIMULATION_STATUS } from '../simulation/WatorSimulation.js';

/**
 * Displays live Wa-Tor population statistics (Chronon, Fish, Sharks, Status)
 * in a Phaser-native panel using matching green and blue colors.
 *
 * Traces to: PUI-01, PUI-04, PUI-06
 */
export class StatsPanel {
    /**
     * @param {Phaser.Scene} scene Owning Phaser scene.
     */
    constructor(scene) {
        this.background = scene.add.graphics();
        this.bounds = { x: 0, y: 0, width: 200, height: 300 };

        const labelStyle = {
            fontFamily: RENDER_CONFIG.fontFamily,
            fontSize: '13px',
            color: COLOR_CONFIG.textMuted
        };
        const valueStyle = {
            fontFamily: RENDER_CONFIG.fontFamily,
            fontSize: '22px',
            fontStyle: 'bold',
            color: COLOR_CONFIG.textPrimary
        };

        this.headerText = scene.add.text(0, 0, 'STATISTICS', {
            fontFamily: RENDER_CONFIG.fontFamily,
            fontSize: '12px',
            fontStyle: 'bold',
            color: COLOR_CONFIG.textMuted
        });

        this.chrononLabel = scene.add.text(0, 0, 'Chronon', labelStyle);
        this.chrononValue = scene.add.text(0, 0, '0', valueStyle);

        this.fishLabel = scene.add.text(0, 0, 'Fish', labelStyle);
        this.fishValue = scene.add.text(0, 0, '0', {
            ...valueStyle,
            color: COLOR_CONFIG.fishHex
        });

        this.sharkLabel = scene.add.text(0, 0, 'Sharks', labelStyle);
        this.sharkValue = scene.add.text(0, 0, '0', {
            ...valueStyle,
            color: COLOR_CONFIG.sharkHex
        });

        this.statusLabel = scene.add.text(0, 0, 'Status', labelStyle);
        this.statusValue = scene.add.text(0, 0, SIMULATION_STATUS.RUNNING, {
            fontFamily: RENDER_CONFIG.fontFamily,
            fontSize: '17px',
            fontStyle: 'bold',
            color: COLOR_CONFIG.statusRunning,
            wordWrap: { width: 170 }
        });
    }

    /**
     * Repositions and resizes the stats panel to fit the given layout rectangle.
     *
     * @param {{x: number, y: number, width: number, height: number}} rect Target bounds.
     * @returns {void}
     */
    setBounds(rect) {
        this.bounds = rect;
        this.background.clear();
        this.background.fillStyle(COLOR_CONFIG.panelBackground, 1);
        this.background.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 8);
        this.background.lineStyle(1, COLOR_CONFIG.panelBorder, 1);
        this.background.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, 8);

        const padX = rect.x + 14;
        const innerW = Math.max(80, rect.width - 28);
        const stepY = Math.min(58, Math.max(42, Math.floor((rect.height - 46) / 4)));
        let y = rect.y + 12;

        this.headerText.setPosition(padX, y);
        y += 24;

        this.chrononLabel.setPosition(padX, y);
        this.chrononValue.setPosition(padX, y + 16);
        y += stepY;

        this.fishLabel.setPosition(padX, y);
        this.fishValue.setPosition(padX, y + 16);
        y += stepY;

        this.sharkLabel.setPosition(padX, y);
        this.sharkValue.setPosition(padX, y + 16);
        y += stepY;

        this.statusLabel.setPosition(padX, y);
        this.statusValue.setPosition(padX, y + 16);
        this.statusValue.setWordWrapWidth(innerW);
    }

    /**
     * Updates displayed chronon, fish, shark, and status values.
     *
     * @param {number} chronon Current chronon number.
     * @param {number} fishCount Current fish count.
     * @param {number} sharkCount Current shark count.
     * @param {string} status Current simulation status string.
     * @returns {void}
     */
    update(chronon, fishCount, sharkCount, status) {
        this.chrononValue.setText(String(chronon));
        this.fishValue.setText(String(fishCount));
        this.sharkValue.setText(String(sharkCount));
        this.statusValue.setText(status);

        if (status === SIMULATION_STATUS.RUNNING) {
            this.statusValue.setColor(COLOR_CONFIG.statusRunning);
        } else if (status === SIMULATION_STATUS.PAUSED) {
            this.statusValue.setColor(COLOR_CONFIG.statusPaused);
        } else {
            this.statusValue.setColor(COLOR_CONFIG.statusTerminal);
        }
    }
}
