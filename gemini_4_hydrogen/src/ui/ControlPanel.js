import { COLOR_CONFIG, RENDER_CONFIG, SPEED_CONFIG } from '../config.js';
import PhaserButton from './PhaserButton.js';

/**
 * Phaser-native control panel containing a horizontal row of speed buttons
 * (`1x`, `5x`, `10x`, `30x`, `60x`) and separate rows for `Play/Pause`, `Step`,
 * and `Reset` action buttons.
 *
 * Traces to: PUI-01, PUI-05
 */
export class ControlPanel {
    /**
     * @param {Phaser.Scene} scene Owning Phaser scene.
     * @param {object} handlers Action callbacks.
     * @param {(speed: number) => void} handlers.onSpeedSelect Speed button handler.
     * @param {() => void} handlers.onTogglePlay Play/Pause button handler.
     * @param {() => void} handlers.onStep Step button handler.
     * @param {() => void} handlers.onReset Reset button handler.
     */
    constructor(scene, handlers) {
        this.background = scene.add.graphics();
        this.bounds = { x: 0, y: 0, width: 210, height: 300 };

        this.headerText = scene.add.text(0, 0, 'CONTROLS', {
            fontFamily: RENDER_CONFIG.fontFamily,
            fontSize: '12px',
            fontStyle: 'bold',
            color: COLOR_CONFIG.textMuted
        });

        this.speedLabel = scene.add.text(0, 0, 'Speed', {
            fontFamily: RENDER_CONFIG.fontFamily,
            fontSize: '13px',
            color: COLOR_CONFIG.textMuted
        });

        const speedStyle = {
            bg: COLOR_CONFIG.buttonBg,
            hover: COLOR_CONFIG.buttonHover,
            active: COLOR_CONFIG.buttonActive,
            disabled: COLOR_CONFIG.buttonDisabled,
            selected: COLOR_CONFIG.buttonActive,
            selectedBorder: COLOR_CONFIG.buttonBorderActive,
            border: COLOR_CONFIG.buttonBorder,
            textColor: COLOR_CONFIG.textPrimary,
            fontSize: 12,
            cornerRadius: 6
        };

        const actionStyle = {
            ...speedStyle,
            fontSize: 14
        };

        this.speedButtons = SPEED_CONFIG.options.map((speedValue) => ({
            speed: speedValue,
            button: new PhaserButton(
                scene,
                0,
                0,
                40,
                30,
                `${speedValue}x`,
                () => handlers.onSpeedSelect(speedValue),
                speedStyle
            )
        }));

        this.playPauseButton = new PhaserButton(
            scene,
            0,
            0,
            120,
            34,
            'Pause',
            handlers.onTogglePlay,
            actionStyle
        );
        this.stepButton = new PhaserButton(
            scene,
            0,
            0,
            120,
            34,
            'Step',
            handlers.onStep,
            actionStyle
        );
        this.resetButton = new PhaserButton(
            scene,
            0,
            0,
            120,
            34,
            'Reset',
            handlers.onReset,
            actionStyle
        );
    }

    /**
     * Repositions the control panel and lays out speed and action buttons.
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

        const padX = rect.x + 12;
        const innerW = Math.max(120, rect.width - 24);
        let y = rect.y + 12;

        this.headerText.setPosition(padX, y);
        y += 22;

        this.speedLabel.setPosition(padX, y);
        y += 20;

        const speedGap = 4;
        const count = this.speedButtons.length;
        const speedBtnW = (innerW - speedGap * (count - 1)) / count;
        const speedBtnH = 30;
        for (let i = 0; i < count; i += 1) {
            const btnX = padX + i * (speedBtnW + speedGap);
            this.speedButtons[i].button.setSize(speedBtnW, speedBtnH);
            this.speedButtons[i].button.setPosition(btnX, y);
        }
        y += speedBtnH + 16;

        const actionBtnH = Math.min(38, Math.max(30, Math.floor((rect.height - 132) / 3)));
        const actionGap = 10;

        this.playPauseButton.setSize(innerW, actionBtnH);
        this.playPauseButton.setPosition(padX, y);
        y += actionBtnH + actionGap;

        this.stepButton.setSize(innerW, actionBtnH);
        this.stepButton.setPosition(padX, y);
        y += actionBtnH + actionGap;

        this.resetButton.setSize(innerW, actionBtnH);
        this.resetButton.setPosition(padX, y);
    }

    /**
     * Synchronizes button labels, active speed highlight, and enabled states.
     *
     * @param {boolean} isRunning Whether simulation is actively advancing.
     * @param {boolean} isTerminal Whether simulation reached an extinction state.
     * @param {number} currentSpeed Currently selected chronons-per-second speed.
     * @returns {void}
     */
    updateState(isRunning, isTerminal, currentSpeed) {
        for (let i = 0; i < this.speedButtons.length; i += 1) {
            const entry = this.speedButtons[i];
            entry.button.setSelected(entry.speed === currentSpeed);
        }

        this.playPauseButton.setLabel(isRunning ? 'Pause' : 'Play');
        this.playPauseButton.setEnabled(!isTerminal);
        this.stepButton.setEnabled(!isRunning && !isTerminal);
        this.resetButton.setEnabled(true);
    }
}
