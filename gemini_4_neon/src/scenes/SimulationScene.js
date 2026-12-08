import CONFIG from '../config.js';
import WatorSimulation from '../simulation/WatorSimulation.js';
import PhaserButton from '../ui/PhaserButton.js';

/**
 * Main Phaser scene owning the Wa-Tor world display, stats panel,
 * simulation controls, and rolling population history chart (PRD AC #2, #5).
 *
 * All visual elements use Phaser Graphics and Text; no DOM overlays or
 * per-cell sprites are used (PRD AC #50).
 */
export default class SimulationScene extends Phaser.Scene {
    /**
     * Create the SimulationScene.
     */
    constructor() {
        super({ key: 'SimulationScene' });
    }

    /**
     * Initialize simulation state, Phaser graphics layers, UI widgets,
     * responsive layout, and resize listener (PRD AC #1, #9).
     */
    create() {
        this.simulation = new WatorSimulation({
            width: CONFIG.GRID_WIDTH,
            height: CONFIG.GRID_HEIGHT,
            fishDensity: CONFIG.FISH_DENSITY,
            sharkDensity: CONFIG.SHARK_DENSITY,
            fishBreedTime: CONFIG.FISH_BREED_TIME,
            sharkBreedTime: CONFIG.SHARK_BREED_TIME,
            initialSharkEnergy: CONFIG.INITIAL_SHARK_ENERGY,
            sharkEnergyGain: CONFIG.SHARK_ENERGY_GAIN,
            sharkEnergyCostPerChronon: CONFIG.SHARK_ENERGY_COST_PER_CHRONON,
            historyLength: CONFIG.HISTORY_LENGTH
        });

        this.speed = CONFIG.DEFAULT_SPEED;
        this.running = !this.simulation.isTerminal();
        this.accumulatorMs = 0;

        // Layout rectangles computed on create and resize
        this.layoutRects = {
            stats: { x: 0, y: 0, width: 0, height: 0 },
            world: { x: 0, y: 0, width: 0, height: 0, cellSize: 1 },
            controls: { x: 0, y: 0, width: 0, height: 0 },
            chart: { x: 0, y: 0, width: 0, height: 0 }
        };

        // Phaser Graphics layers (PRD AC #50)
        this.panelGraphics = this.add.graphics();
        this.worldGraphics = this.add.graphics();
        this.chartGraphics = this.add.graphics();

        this._createStatsText();
        this._createControlButtons();

        this._computeLayout(this.scale.width, this.scale.height);
        this._syncControlStates();
        this._renderAll();

        this.scale.on('resize', this._handleResize, this);
        this.events.once('shutdown', () => {
            this.scale.off('resize', this._handleResize, this);
        });
    }

    /**
     * Advance the simulation according to the selected chronons-per-second
     * speed and redraw immediately when one or more chronons advance (PRD AC #29, #48, #49).
     *
     * @param {number} _time - Elapsed time in ms.
     * @param {number} delta - Frame delta in ms.
     */
    update(_time, delta) {
        if (!this.running || this.simulation.isTerminal()) {
            return;
        }

        // Cap delta to avoid catch-up spikes after tab throttling (PRD AC #49)
        const clampedDelta = Math.min(delta, 100);
        this.accumulatorMs += clampedDelta;

        const stepIntervalMs = 1000 / this.speed;
        let stepped = false;

        while (this.accumulatorMs >= stepIntervalMs) {
            this.accumulatorMs -= stepIntervalMs;
            const advanced = this.simulation.step();
            if (advanced) {
                stepped = true;
            }
            if (this.simulation.isTerminal()) {
                this.running = false;
                this.accumulatorMs = 0;
                this._syncControlStates();
                break;
            }
        }

        if (stepped) {
            this._renderAll();
        }
    }

    /**
     * Create Phaser Text objects for the stats panel (PRD AC #30).
     *
     * @private
     */
    _createStatsText() {
        const labelStyle = {
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            color: CONFIG.COLORS.TEXT_MUTED
        };
        const valueStyle = {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: CONFIG.COLORS.TEXT_PRIMARY
        };

        this.statsUI = {
            chrononLabel: this.add.text(0, 0, 'CHRONON', labelStyle),
            chrononValue: this.add.text(0, 0, '0', valueStyle),
            fishLabel: this.add.text(0, 0, 'FISH', labelStyle),
            fishValue: this.add.text(0, 0, '0', { ...valueStyle, color: CONFIG.COLORS.FISH_HEX }),
            sharkLabel: this.add.text(0, 0, 'SHARKS', labelStyle),
            sharkValue: this.add.text(0, 0, '0', { ...valueStyle, color: CONFIG.COLORS.SHARK_HEX }),
            statusLabel: this.add.text(0, 0, 'STATUS', labelStyle),
            statusValue: this.add.text(0, 0, 'Running', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '17px',
                fontStyle: 'bold',
                color: CONFIG.COLORS.STATUS_RUNNING
            })
        };
    }

    /**
     * Create speed selector buttons and action buttons using PhaserButton (PRD AC #31-#36).
     *
     * @private
     */
    _createControlButtons() {
        const speedStyle = { fontSize: 13, cornerRadius: 6 };
        const actionStyle = { fontSize: 15, cornerRadius: 8 };

        this.speedButtons = CONFIG.SPEED_OPTIONS.map((spd) => {
            return {
                speed: spd,
                button: new PhaserButton(
                    this,
                    0,
                    0,
                    40,
                    34,
                    `${spd}x`,
                    () => this._onSpeedSelected(spd),
                    speedStyle
                )
            };
        });

        this.playPauseButton = new PhaserButton(
            this,
            0,
            0,
            160,
            40,
            'Pause',
            () => this._onTogglePlayPause(),
            actionStyle
        );

        this.stepButton = new PhaserButton(
            this,
            0,
            0,
            160,
            40,
            'Step',
            () => this._onStep(),
            actionStyle
        );

        this.resetButton = new PhaserButton(
            this,
            0,
            0,
            160,
            40,
            'Reset',
            () => this._onReset(),
            actionStyle
        );
    }

    /**
     * Handle selection of a speed button without resuming if paused (PRD AC #34, #35).
     *
     * @param {number} newSpeed - Selected speed in chronons per second.
     * @private
     */
    _onSpeedSelected(newSpeed) {
        this.speed = newSpeed;
        this.accumulatorMs = 0;
        this._syncControlStates();
    }

    /**
     * Toggle between Running and Paused when not in a terminal state (PRD AC #34, #35, #43).
     *
     * @private
     */
    _onTogglePlayPause() {
        if (this.simulation.isTerminal()) {
            return;
        }
        this.running = !this.running;
        this.accumulatorMs = 0;
        this._syncControlStates();
        this._updateStatsText();
    }

    /**
     * Advance exactly one chronon while paused (PRD AC #35).
     *
     * @private
     */
    _onStep() {
        if (this.running || this.simulation.isTerminal()) {
            return;
        }
        this.simulation.step();
        if (this.simulation.isTerminal()) {
            this.running = false;
        }
        this._syncControlStates();
        this._renderAll();
    }

    /**
     * Reset the simulation to a new random world at chronon 0 and resume running (PRD AC #36).
     *
     * @private
     */
    _onReset() {
        this.simulation.reset();
        this.running = !this.simulation.isTerminal();
        this.accumulatorMs = 0;
        this._syncControlStates();
        this._renderAll();
    }

    /**
     * Synchronize button labels, selected states, and enabled states with simulation state.
     *
     * @private
     */
    _syncControlStates() {
        const terminal = this.simulation.isTerminal();

        for (const item of this.speedButtons) {
            item.button.setSelected(item.speed === this.speed);
            item.button.setEnabled(true);
        }

        this.playPauseButton.setLabel(this.running ? 'Pause' : 'Play');
        this.playPauseButton.setEnabled(!terminal);

        this.stepButton.setEnabled(!this.running && !terminal);
        this.resetButton.setEnabled(true);
    }

    /**
     * Recompute layout and re-render when the browser window resizes (PRD AC #9).
     *
     * @param {Phaser.Structs.Size} gameSize - New Phaser scale size.
     * @private
     */
    _handleResize(gameSize) {
        this._computeLayout(gameSize.width, gameSize.height);
        this._renderAll();
    }

    /**
     * Compute responsive layout rectangles for wide and narrow/tablet viewports (PRD AC #8, #51, #52).
     *
     * Wide layout: stats left, centered world middle, controls right, chart across bottom.
     * Narrow/tablet layout: centered world top, stats + controls below, chart across bottom.
     *
     * @param {number} width - Viewport width in CSS pixels.
     * @param {number} height - Viewport height in CSS pixels.
     * @private
     */
    _computeLayout(width, height) {
        const pad = 12;
        const gap = 12;
        const isWide = width >= CONFIG.WIDE_LAYOUT_MIN_WIDTH;

        const chartHeight = Math.max(70, Math.min(130, Math.floor(height * 0.16)));
        const chartRect = {
            x: pad,
            y: height - pad - chartHeight,
            width: Math.max(100, width - pad * 2),
            height: chartHeight
        };

        const mainTop = pad;
        const mainHeight = Math.max(120, chartRect.y - gap - mainTop);

        let statsRect;
        let controlsRect;
        let worldAvail;

        if (isWide) {
            const statsW = Math.min(200, Math.max(150, Math.floor(width * 0.16)));
            const controlsW = Math.min(260, Math.max(210, Math.floor(width * 0.22)));

            statsRect = { x: pad, y: mainTop, width: statsW, height: mainHeight };
            controlsRect = {
                x: width - pad - controlsW,
                y: mainTop,
                width: controlsW,
                height: mainHeight
            };
            worldAvail = {
                x: statsRect.x + statsRect.width + gap,
                y: mainTop,
                width: Math.max(80, controlsRect.x - gap - (statsRect.x + statsRect.width + gap)),
                height: mainHeight
            };
        } else {
            // Tablet / narrow layout (e.g., iPad mini 744x1133)
            const panelHeight = 205;
            const worldHeight = Math.max(120, mainHeight - panelHeight - gap);

            worldAvail = {
                x: pad,
                y: mainTop,
                width: Math.max(80, width - pad * 2),
                height: worldHeight
            };

            const panelY = mainTop + worldHeight + gap;
            const halfW = Math.floor((width - pad * 2 - gap) / 2);

            statsRect = {
                x: pad,
                y: panelY,
                width: halfW,
                height: panelHeight
            };
            controlsRect = {
                x: pad + halfW + gap,
                y: panelY,
                width: width - pad * 2 - gap - halfW,
                height: panelHeight
            };
        }

        // Fit and center the simulation grid inside worldAvail while preserving aspect ratio (PRD AC #8)
        const cellSize = Math.min(
            worldAvail.width / this.simulation.width,
            worldAvail.height / this.simulation.height
        );
        const worldW = cellSize * this.simulation.width;
        const worldH = cellSize * this.simulation.height;
        const worldRect = {
            x: worldAvail.x + (worldAvail.width - worldW) / 2,
            y: worldAvail.y + (worldAvail.height - worldH) / 2,
            width: worldW,
            height: worldH,
            cellSize
        };

        this.layoutRects = {
            stats: statsRect,
            world: worldRect,
            controls: controlsRect,
            chart: chartRect
        };

        this._positionStatsUI(statsRect);
        this._positionControlButtons(controlsRect);
        this._drawPanelBackgrounds();
    }

    /**
     * Position stats text elements inside the stats panel rectangle.
     *
     * @param {{x: number, y: number, width: number, height: number}} rect - Stats panel bounds.
     * @private
     */
    _positionStatsUI(rect) {
        const innerPad = 14;
        const x = rect.x + innerPad;
        const compact = rect.height < 260;
        const rowGap = compact ? 44 : 58;
        const valueOffset = compact ? 15 : 18;
        let y = rect.y + (compact ? 12 : 18);

        const items = [
            [this.statsUI.chrononLabel, this.statsUI.chrononValue],
            [this.statsUI.fishLabel, this.statsUI.fishValue],
            [this.statsUI.sharkLabel, this.statsUI.sharkValue],
            [this.statsUI.statusLabel, this.statsUI.statusValue]
        ];

        for (const [label, value] of items) {
            label.setPosition(x, y);
            value.setPosition(x, y + valueOffset);
            y += rowGap;
        }
    }

    /**
     * Position speed buttons in one horizontal row and action buttons each on its own row (PRD AC #32, #33).
     *
     * @param {{x: number, y: number, width: number, height: number}} rect - Controls panel bounds.
     * @private
     */
    _positionControlButtons(rect) {
        const innerPad = 12;
        const availW = Math.max(120, rect.width - innerPad * 2);
        const startX = rect.x + innerPad;
        const compact = rect.height < 260;
        let y = rect.y + (compact ? 12 : 18);

        // Speed buttons in a single horizontal row (PRD AC #32)
        const count = this.speedButtons.length;
        const btnGap = 5;
        const speedBtnW = Math.floor((availW - btnGap * (count - 1)) / count);
        const speedBtnH = compact ? 32 : 36;

        for (let i = 0; i < count; i++) {
            const bx = startX + i * (speedBtnW + btnGap);
            const btn = this.speedButtons[i].button;
            btn.setSize(speedBtnW, speedBtnH);
            btn.setPosition(bx, y);
        }

        y += speedBtnH + (compact ? 12 : 20);

        // Action buttons: Play/Pause, Step, Reset — each on its own row (PRD AC #33)
        const actionBtnH = compact ? 36 : 42;
        const actionGap = compact ? 8 : 12;
        const actions = [this.playPauseButton, this.stepButton, this.resetButton];

        for (const btn of actions) {
            btn.setSize(availW, actionBtnH);
            btn.setPosition(startX, y);
            y += actionBtnH + actionGap;
        }
    }

    /**
     * Draw static panel containers for stats, controls, and chart.
     *
     * @private
     */
    _drawPanelBackgrounds() {
        const g = this.panelGraphics;
        g.clear();

        const { stats, controls, chart } = this.layoutRects;
        const panels = [stats, controls];

        for (const p of panels) {
            g.fillStyle(CONFIG.COLORS.PANEL_BG, 1);
            g.fillRoundedRect(p.x, p.y, p.width, p.height, 10);
            g.lineStyle(1, CONFIG.COLORS.PANEL_BORDER, 1);
            g.strokeRoundedRect(p.x, p.y, p.width, p.height, 10);
        }

        g.fillStyle(CONFIG.COLORS.CHART_BG, 1);
        g.fillRoundedRect(chart.x, chart.y, chart.width, chart.height, 8);
        g.lineStyle(1, CONFIG.COLORS.CHART_BORDER, 1);
        g.strokeRoundedRect(chart.x, chart.y, chart.width, chart.height, 8);
    }

    /**
     * Render world, stats text, and population history chart.
     *
     * @private
     */
    _renderAll() {
        this._renderWorld();
        this._updateStatsText();
        this._renderHistoryChart();
    }

    /**
     * Render the Wa-Tor world using Phaser Graphics circles with no grid lines (PRD AC #28, #29, #50).
     *
     * @private
     */
    _renderWorld() {
        const g = this.worldGraphics;
        const { x, y, width, height, cellSize } = this.layoutRects.world;
        const sim = this.simulation;

        g.clear();

        // Water background
        g.fillStyle(CONFIG.COLORS.WATER_BG, 1);
        g.fillRect(x, y, width, height);
        g.lineStyle(1, CONFIG.COLORS.WATER_BORDER, 1);
        g.strokeRect(x, y, width, height);

        const fishRadius = Math.max(1, cellSize * CONFIG.FISH_RADIUS_RATIO);
        const sharkRadius = Math.max(1.2, cellSize * CONFIG.SHARK_RADIUS_RATIO);
        const halfCell = cellSize * 0.5;
        const gridWidth = sim.width;

        // Draw fish (green circles)
        g.fillStyle(CONFIG.COLORS.FISH, 1);
        for (const entity of sim.entities.values()) {
            if (entity.type !== 'fish') continue;
            const col = entity.position % gridWidth;
            const row = (entity.position - col) / gridWidth;
            g.fillCircle(x + col * cellSize + halfCell, y + row * cellSize + halfCell, fishRadius);
        }

        // Draw sharks (blue circles, slightly larger than fish)
        g.fillStyle(CONFIG.COLORS.SHARK, 1);
        for (const entity of sim.entities.values()) {
            if (entity.type !== 'shark') continue;
            const col = entity.position % gridWidth;
            const row = (entity.position - col) / gridWidth;
            g.fillCircle(x + col * cellSize + halfCell, y + row * cellSize + halfCell, sharkRadius);
        }
    }

    /**
     * Update the Chronon, Fish, Sharks, and Status text values (PRD AC #30, #38-#42).
     *
     * @private
     */
    _updateStatsText() {
        const sim = this.simulation;
        this.statsUI.chrononValue.setText(String(sim.chronon));
        this.statsUI.fishValue.setText(String(sim.fishCount));
        this.statsUI.sharkValue.setText(String(sim.sharkCount));

        let statusText;
        let statusColor;
        if (sim.terminalStatus !== null) {
            statusText = sim.terminalStatus;
            statusColor = CONFIG.COLORS.STATUS_TERMINAL;
        } else if (this.running) {
            statusText = 'Running';
            statusColor = CONFIG.COLORS.STATUS_RUNNING;
        } else {
            statusText = 'Paused';
            statusColor = CONFIG.COLORS.STATUS_PAUSED;
        }

        this.statsUI.statusValue.setText(statusText);
        this.statsUI.statusValue.setColor(statusColor);
    }

    /**
     * Render the rolling 500-chronon population history chart with no titles or labels (PRD AC #44-#47).
     *
     * @private
     */
    _renderHistoryChart() {
        const g = this.chartGraphics;
        const { x, y, width, height } = this.layoutRects.chart;
        const history = this.simulation.history;

        g.clear();

        if (history.length < 2) {
            return;
        }

        const padX = 10;
        const padY = 10;
        const plotX = x + padX;
        const plotY = y + padY;
        const plotW = Math.max(1, width - padX * 2);
        const plotH = Math.max(1, height - padY * 2);

        let maxPop = 1;
        for (let i = 0; i < history.length; i++) {
            if (history[i].fish > maxPop) maxPop = history[i].fish;
            if (history[i].sharks > maxPop) maxPop = history[i].sharks;
        }

        const maxSamples = Math.max(1, this.simulation.historyLength - 1);
        const xStep = plotW / maxSamples;

        // Fish population line (green)
        g.lineStyle(2, CONFIG.COLORS.FISH, 1);
        g.beginPath();
        for (let i = 0; i < history.length; i++) {
            const px = plotX + i * xStep;
            const py = plotY + plotH - (history[i].fish / maxPop) * plotH;
            if (i === 0) {
                g.moveTo(px, py);
            } else {
                g.lineTo(px, py);
            }
        }
        g.strokePath();

        // Shark population line (blue)
        g.lineStyle(2, CONFIG.COLORS.SHARK, 1);
        g.beginPath();
        for (let i = 0; i < history.length; i++) {
            const px = plotX + i * xStep;
            const py = plotY + plotH - (history[i].sharks / maxPop) * plotH;
            if (i === 0) {
                g.moveTo(px, py);
            } else {
                g.lineTo(px, py);
            }
        }
        g.strokePath();
    }
}
