import {
    COLOR_CONFIG,
    LAYOUT_CONFIG,
    RENDER_CONFIG,
    SIMULATION_CONFIG,
    SPEED_CONFIG
} from '../config.js';
import { Random } from '../simulation/Random.js';
import { WatorSimulation } from '../simulation/WatorSimulation.js';
import PhaserButton from '../ui/PhaserButton.js';

/**
 * Main scene presenting the Wa-Tor simulation.
 *
 * Owns every Phaser-native presentation concern: the water world, population
 * stats, playback and speed controls, and the rolling population history
 * chart. The simulation engine is treated as a black box driven through
 * `step()`, `reset()`, and `stats()`; the scene never mutates model state.
 *
 * Traces to: world-rendering 1-8, simulation-controls 1-9,
 * population-history 2-5, app-shell 2
 */
export class SimulationScene extends Phaser.Scene {
    /**
     * Create the simulation scene.
     */
    constructor() {
        super({ key: 'SimulationScene' });
        this.simulation = null;
        this.running = true;
        this.speed = SPEED_CONFIG.defaultSpeed;
        this.accumulatorMs = 0;
        this.layout = null;
        this.worldGraphics = null;
        this.panelGraphics = null;
        this.chartGraphics = null;
        this.worldBorder = null;
        this.chartBorder = null;
        this.statValues = null;
        this.playButton = null;
        this.stepButton = null;
        this.resetButton = null;
        this.speedButtons = [];
        this.terminalBanner = null;
        this._lastStatsSignature = '';
    }

    /**
     * Build the world, graphics layers, stats, chart, and controls.
     */
    create() {
        this.cameras.main.setBackgroundColor(COLOR_CONFIG.appBackgroundHex);

        this.simulation = new WatorSimulation(SIMULATION_CONFIG, new Random());
        this.running = true;
        this.speed = SPEED_CONFIG.defaultSpeed;
        this.accumulatorMs = 0;

        this.worldGraphics = this.add.graphics();
        this.panelGraphics = this.add.graphics();
        this.chartGraphics = this.add.graphics();
        this.worldBorder = this.add.graphics();
        this.chartBorder = this.add.graphics();

        this.buildControls();
        this.buildStats();
        this.terminalBanner = this.add.text(0, 0, '', {
            fontFamily: RENDER_CONFIG.fontFamily,
            fontSize: '22px',
            color: COLOR_CONFIG.statusTerminal,
            fontStyle: 'bold'
        });
        this.terminalBanner.setOrigin(0.5, 0.5);
        this.terminalBanner.setVisible(false);

        this.relayout();
        this.scale.on('resize', this.relayout, this);
        this.events.once('shutdown', this.shutdown, this);

        this.renderWorld();
        this.renderStats();
        this.renderChart();
        this.refreshControlStates();
    }

    /**
     * Advance the simulation from accumulated frame time while running.
     *
     * @param {number} time - Scene time in milliseconds.
     * @param {number} delta - Milliseconds since the previous frame.
     */
    update(time, delta) {
        if (!this.running || this.isTerminal()) {
            return;
        }

        const clampedDelta = Math.min(delta, SPEED_CONFIG.maxFrameDeltaMs);
        const intervalMs = 1000 / this.speed;
        this.accumulatorMs += clampedDelta;

        let advanced = false;
        while (this.accumulatorMs >= intervalMs) {
            this.accumulatorMs -= intervalMs;
            this.simulation.step();
            advanced = true;
            if (this.simulation.terminalState !== null) {
                this.accumulatorMs = 0;
                break;
            }
        }

        if (advanced) {
            this.renderWorld();
            this.renderStats();
            this.renderChart();
            this.checkTerminal();
        }
    }

    /**
     * Recompute the responsive layout and repaint all layers.
     */
    relayout() {
        if (!this.simulation) {
            return;
        }
        this.layout = this.computeLayout(this.scale.width, this.scale.height);
        this.applyLayoutToControls();
        this.applyLayoutToStats();
        this.renderWorld();
        this.renderChart();
        this.positionTerminalBanner();
    }

    /**
     * Compute wide or compact layout rectangles for a viewport.
     *
     * @param {number} viewWidth - Viewport width in pixels.
     * @param {number} viewHeight - Viewport height in pixels.
     * @returns {Object} Layout rectangles for world, stats, controls, chart.
     */
    computeLayout(viewWidth, viewHeight) {
        const pad = LAYOUT_CONFIG.padding;
        const gap = LAYOUT_CONFIG.gap;
        const wide = viewWidth >= LAYOUT_CONFIG.wideMinWidth;
        const chartHeight = wide
            ? LAYOUT_CONFIG.chartHeightWide
            : LAYOUT_CONFIG.chartHeightCompact;

        const chart = {
            x: pad,
            y: Math.max(pad, viewHeight - chartHeight - pad),
            width: Math.max(0, viewWidth - pad * 2),
            height: chartHeight
        };
        const contentBottom = Math.max(pad, chart.y - gap);
        const stats = { x: 0, y: 0, width: 0, height: 0 };
        const controls = { x: 0, y: 0, width: 0, height: 0 };
        let worldRegion;

        if (wide) {
            const sideWidth = Phaser.Math.Clamp(
                Math.round(viewWidth * 0.16),
                LAYOUT_CONFIG.sidePanelMinWidth,
                LAYOUT_CONFIG.sidePanelMaxWidth
            );
            stats.x = pad;
            stats.y = pad;
            stats.width = sideWidth;
            stats.height = Math.max(0, contentBottom - pad);

            controls.x = viewWidth - pad - sideWidth;
            controls.y = pad;
            controls.width = sideWidth;
            controls.height = Math.max(0, contentBottom - pad);

            worldRegion = {
                x: stats.x + sideWidth + gap,
                y: pad,
                width: Math.max(0, controls.x - gap - (stats.x + sideWidth + gap)),
                height: Math.max(0, contentBottom - pad)
            };
        } else {
            const statsHeight = 96;
            const remaining = Math.max(0, contentBottom - pad);
            const controlsHeight = Math.max(
                LAYOUT_CONFIG.compactControlsMinHeight,
                Math.round(remaining * 0.32)
            );
            const worldHeight = Math.max(
                0,
                remaining - statsHeight - controlsHeight - gap * 2
            );

            worldRegion = {
                x: pad,
                y: pad,
                width: Math.max(0, viewWidth - pad * 2),
                height: worldHeight
            };
            stats.x = pad;
            stats.y = worldRegion.y + worldRegion.height + gap;
            stats.width = Math.max(0, viewWidth - pad * 2);
            stats.height = statsHeight;

            controls.x = pad;
            controls.y = stats.y + stats.height + gap;
            controls.width = Math.max(0, viewWidth - pad * 2);
            controls.height = controlsHeight;
        }

        return {
            wide,
            stats,
            controls,
            chart,
            world: this.fitWorldRect(worldRegion)
        };
    }

    /**
     * Fit the logical grid into a region while preserving aspect ratio.
     *
     * @param {{x: number, y: number, width: number, height: number}} region -
     *   Available region.
     * @returns {{x: number, y: number, width: number, height: number,
     *   cellSize: number}} Centered world rectangle and cell size.
     */
    fitWorldRect(region) {
        const gridWidth = this.simulation.width;
        const gridHeight = this.simulation.height;
        const cellSize = Math.max(
            0.1,
            Math.min(region.width / gridWidth, region.height / gridHeight)
        );
        const width = cellSize * gridWidth;
        const height = cellSize * gridHeight;
        return {
            x: region.x + (region.width - width) / 2,
            y: region.y + (region.height - height) / 2,
            width,
            height,
            cellSize
        };
    }

    /**
     * Redraw the water world and every living creature.
     */
    renderWorld() {
        if (!this.layout || !this.worldGraphics) {
            return;
        }
        const world = this.layout.world;
        const graphics = this.worldGraphics;
        graphics.clear();
        graphics.fillStyle(COLOR_CONFIG.waterBackground, 1);
        graphics.fillRect(world.x, world.y, world.width, world.height);

        const cell = world.cellSize;
        const fishRadius = Math.max(0.5, cell * RENDER_CONFIG.fishRadiusRatio);
        const sharkRadius = Math.max(0.5, cell * RENDER_CONFIG.sharkRadiusRatio);

        for (const entity of this.simulation.entities.values()) {
            const center = this.cellCenter(entity.index);
            if (entity.species === 'fish') {
                graphics.fillStyle(COLOR_CONFIG.fish, 1);
                graphics.fillCircle(center.x, center.y, fishRadius);
            } else if (entity.species === 'shark') {
                graphics.fillStyle(COLOR_CONFIG.shark, 1);
                graphics.fillCircle(center.x, center.y, sharkRadius);
            }
        }

        this.worldBorder.clear();
        this.worldBorder.lineStyle(1, COLOR_CONFIG.worldBorder, 1);
        this.worldBorder.strokeRect(world.x, world.y, world.width, world.height);
    }

    /**
     * Convert a flat grid index to the pixel center of its cell.
     *
     * @param {number} index - Flat grid index.
     * @returns {{x: number, y: number}} Pixel center.
     */
    cellCenter(index) {
        const world = this.layout.world;
        const col = index % this.simulation.width;
        const row = Math.floor(index / this.simulation.width);
        return {
            x: world.x + (col + 0.5) * world.cellSize,
            y: world.y + (row + 0.5) * world.cellSize
        };
    }

    /**
     * Create the stats panel label/value text objects.
     */
    buildStats() {
        const labelStyle = {
            fontFamily: RENDER_CONFIG.fontFamily,
            fontSize: '15px',
            color: COLOR_CONFIG.textMuted
        };
        const valueStyle = {
            fontFamily: RENDER_CONFIG.fontFamily,
            fontSize: '22px',
            color: COLOR_CONFIG.textPrimary,
            fontStyle: 'bold'
        };

        this.statValues = {
            chronon: this.makeStatRow('Chronon', labelStyle, valueStyle),
            fish: this.makeStatRow('Fish', labelStyle, {
                ...valueStyle,
                color: COLOR_CONFIG.fishHex
            }),
            sharks: this.makeStatRow('Sharks', labelStyle, {
                ...valueStyle,
                color: COLOR_CONFIG.sharkHex
            }),
            status: this.makeStatRow('Status', labelStyle, {
                ...valueStyle,
                fontSize: '18px'
            })
        };
    }

    /**
     * Create one label/value pair for the stats panel.
     *
     * @param {string} label - Row label.
     * @param {Object} labelStyle - Phaser text style for the label.
     * @param {Object} valueStyle - Phaser text style for the value.
     * @returns {{label: Phaser.GameObjects.Text,
     *   value: Phaser.GameObjects.Text}} The row objects.
     */
    makeStatRow(label, labelStyle, valueStyle) {
        const labelText = this.add.text(0, 0, label, labelStyle);
        const valueText = this.add.text(0, 0, '', valueStyle);
        return { label: labelText, value: valueText };
    }

    /**
     * Position the stats panel rows inside the current stats rectangle.
     */
    applyLayoutToStats() {
        if (!this.statValues) {
            return;
        }
        const stats = this.layout.stats;
        this.panelGraphics.clear();
        this.panelGraphics.fillStyle(COLOR_CONFIG.panelBackground, 1);
        this.panelGraphics.fillRoundedRect(stats.x, stats.y, stats.width, stats.height, 6);
        this.panelGraphics.lineStyle(1, COLOR_CONFIG.panelBorder, 1);
        this.panelGraphics.strokeRoundedRect(stats.x, stats.y, stats.width, stats.height, 6);

        const rows = [
            this.statValues.chronon,
            this.statValues.fish,
            this.statValues.sharks,
            this.statValues.status
        ];
        const rowHeight = Math.min(54, stats.height / rows.length);
        rows.forEach((row, i) => {
            const top = stats.y + i * rowHeight + 8;
            row.label.setPosition(stats.x + 12, top);
            row.value.setPosition(stats.x + 12, top + 18);
            const maxWidth = Math.max(20, stats.width - 24);
            row.value.setFontSize(Math.min(22, Math.max(14, maxWidth / 7)));
        });
    }

    /**
     * Refresh the stats values and status text when they change.
     */
    renderStats() {
        if (!this.statValues) {
            return;
        }
        const stats = this.simulation.stats();
        const statusText = this.statusText();
        const signature = `${stats.chronon}|${stats.fish}|${stats.sharks}|${statusText}`;
        if (signature === this._lastStatsSignature) {
            return;
        }
        this._lastStatsSignature = signature;

        this.statValues.chronon.value.setText(String(stats.chronon));
        this.statValues.fish.value.setText(String(stats.fish));
        this.statValues.sharks.value.setText(String(stats.sharks));
        this.statValues.status.value.setText(statusText);
        this.statValues.status.value.setColor(this.statusColor());
    }

    /**
     * Resolve the Status text from playback and terminal state.
     *
     * @returns {string} The status label.
     */
    statusText() {
        if (this.simulation.terminalState !== null) {
            return this.simulation.terminalState;
        }
        return this.running ? 'Running' : 'Paused';
    }

    /**
     * Resolve the Status text color from playback and terminal state.
     *
     * @returns {string} A CSS color string.
     */
    statusColor() {
        if (this.simulation.terminalState !== null) {
            return COLOR_CONFIG.statusTerminal;
        }
        return this.running
            ? COLOR_CONFIG.statusRunning
            : COLOR_CONFIG.statusPaused;
    }

    /**
     * Redraw the rolling population history chart.
     */
    renderChart() {
        if (!this.layout || !this.chartGraphics) {
            return;
        }
        const chart = this.layout.chart;
        const graphics = this.chartGraphics;
        graphics.clear();
        graphics.fillStyle(COLOR_CONFIG.chartBackground, 1);
        graphics.fillRect(chart.x, chart.y, chart.width, chart.height);

        this.chartBorder.clear();
        this.chartBorder.lineStyle(1, COLOR_CONFIG.chartBorder, 1);
        this.chartBorder.strokeRect(chart.x, chart.y, chart.width, chart.height);

        const history = this.simulation.history;
        if (history.length < 2 || chart.width <= 0 || chart.height <= 0) {
            return;
        }

        let peak = RENDER_CONFIG.minChartScaleFloor;
        for (const sample of history) {
            peak = Math.max(peak, sample.fish, sample.sharks);
        }

        this.drawHistoryLine(history, 'fish', COLOR_CONFIG.fish, peak);
        this.drawHistoryLine(history, 'sharks', COLOR_CONFIG.shark, peak);
    }

    /**
     * Draw one population polyline inside the chart rectangle.
     *
     * @param {Array<{fish: number, sharks: number}>} history - Samples.
     * @param {string} key - Either `fish` or `sharks`.
     * @param {number} color - Phaser color value.
     * @param {number} peak - Vertical scale maximum.
     */
    drawHistoryLine(history, key, color, peak) {
        const chart = this.layout.chart;
        const graphics = this.chartGraphics;
        const stepX = chart.width / Math.max(1, this.simulation.historyLength - 1);
        const baseY = chart.y + chart.height - 2;
        const usableHeight = chart.height - 6;

        graphics.lineStyle(2, color, 1);
        graphics.beginPath();
        history.forEach((sample, i) => {
            const x = chart.x + i * stepX;
            const y = baseY - (sample[key] / peak) * usableHeight;
            if (i === 0) {
                graphics.moveTo(x, y);
            } else {
                graphics.lineTo(x, y);
            }
        });
        graphics.strokePath();
    }

    /**
     * Create the speed and action buttons.
     */
    buildControls() {
        const speedStyle = {
            bg: COLOR_CONFIG.buttonBg,
            hover: COLOR_CONFIG.buttonHover,
            active: COLOR_CONFIG.buttonActive,
            disabled: COLOR_CONFIG.buttonDisabled,
            selected: COLOR_CONFIG.buttonActive,
            selectedBorder: COLOR_CONFIG.buttonBorderActive,
            border: COLOR_CONFIG.buttonBorder,
            textColor: COLOR_CONFIG.textPrimary,
            fontSize: 15,
            cornerRadius: 6
        };
        const actionStyle = {
            ...speedStyle,
            fontSize: 17
        };

        this.speedButtons = SPEED_CONFIG.options.map((option) => {
            const button = new PhaserButton(
                this,
                0,
                0,
                10,
                10,
                `${option}x`,
                () => this.onSpeedSelected(option),
                speedStyle
            );
            button.speedOption = option;
            return button;
        });

        this.playButton = new PhaserButton(
            this, 0, 0, 10, 10, 'Pause', () => this.onPlayPause(), actionStyle
        );
        this.stepButton = new PhaserButton(
            this, 0, 0, 10, 10, 'Step', () => this.onStep(), actionStyle
        );
        this.resetButton = new PhaserButton(
            this, 0, 0, 10, 10, 'Reset', () => this.onReset(), actionStyle
        );
        this.syncSpeedButtons();
    }

    /**
     * Position and size the controls inside the current controls rectangle.
     */
    applyLayoutToControls() {
        if (!this.playButton) {
            return;
        }
        const controls = this.layout.controls;
        const gap = 8;
        const pad = 10;
        const innerWidth = Math.max(0, controls.width - pad * 2);

        const speedHeight = this.layout.wide ? 38 : 40;
        const speedGap = 6;
        const speedWidth = Math.max(
            10,
            (innerWidth - speedGap * (this.speedButtons.length - 1)) /
                this.speedButtons.length
        );
        this.speedButtons.forEach((button, i) => {
            button.setSize(speedWidth, speedHeight);
            button.setPosition(
                controls.x + pad + i * (speedWidth + speedGap),
                controls.y + pad
            );
        });

        const actionTop = controls.y + pad + speedHeight + gap;
        const actionHeight = this.layout.wide
            ? Math.min(
                48,
                Math.max(
                    34,
                    (controls.height - speedHeight - gap - pad * 2) / 3 - gap
                )
            )
            : 42;
        const actions = [this.playButton, this.stepButton, this.resetButton];
        actions.forEach((button, i) => {
            button.setSize(innerWidth, actionHeight);
            button.setPosition(
                controls.x + pad,
                actionTop + i * (actionHeight + gap)
            );
        });
    }

    /**
     * Handle a speed button selection.
     *
     * @param {number} option - Selected chronons-per-second value.
     */
    onSpeedSelected(option) {
        this.speed = option;
        this.syncSpeedButtons();
    }

    /**
     * Toggle between running and paused.
     */
    onPlayPause() {
        if (this.isTerminal()) {
            return;
        }
        this.running = !this.running;
        this.refreshControlStates();
        this.renderStats();
    }

    /**
     * Advance exactly one chronon while paused.
     */
    onStep() {
        if (this.running || this.isTerminal()) {
            return;
        }
        this.simulation.step();
        this.renderWorld();
        this.renderStats();
        this.renderChart();
        this.checkTerminal();
    }

    /**
     * Reset to a fresh random world and resume running.
     */
    onReset() {
        this.simulation.reset();
        this.accumulatorMs = 0;
        this.running = true;
        this._lastStatsSignature = '';
        this.terminalBanner.setVisible(false);
        this.refreshControlStates();
        this.renderWorld();
        this.renderStats();
        this.renderChart();
    }

    /**
     * Reflect terminal state in controls and the banner.
     */
    checkTerminal() {
        if (!this.isTerminal()) {
            return;
        }
        this.running = false;
        this.terminalBanner.setText(this.simulation.terminalState);
        this.terminalBanner.setVisible(true);
        this.positionTerminalBanner();
        this.refreshControlStates();
        this.renderStats();
    }

    /**
     * Center the terminal banner over the world rectangle.
     */
    positionTerminalBanner() {
        if (!this.layout || !this.terminalBanner) {
            return;
        }
        const world = this.layout.world;
        this.terminalBanner.setPosition(
            world.x + world.width / 2,
            world.y + world.height / 2
        );
    }

    /**
     * Whether the simulation has reached a terminal extinction state.
     *
     * @returns {boolean} True when terminal.
     */
    isTerminal() {
        return this.simulation !== null && this.simulation.terminalState !== null;
    }

    /**
     * Update enabled/selected/label states for all controls.
     */
    refreshControlStates() {
        const terminal = this.isTerminal();
        this.playButton.setLabel(this.running ? 'Pause' : 'Play');
        this.playButton.setEnabled(!terminal);
        this.stepButton.setEnabled(!this.running && !terminal);
        this.syncSpeedButtons();
        this._lastStatsSignature = '';
    }

    /**
     * Mark the selected speed button.
     */
    syncSpeedButtons() {
        for (const button of this.speedButtons) {
            button.setSelected(button.speedOption === this.speed);
        }
    }

    /**
     * Release scene-level listeners on shutdown.
     */
    shutdown() {
        this.scale.off('resize', this.relayout, this);
    }
}
