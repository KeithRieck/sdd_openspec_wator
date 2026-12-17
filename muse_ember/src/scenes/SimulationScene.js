import { CONFIG } from '../config.js';
import WatorSimulation from '../simulation/WatorSimulation.js';
import Fish from '../simulation/Fish.js';
import PhaserButton from '../ui/PhaserButton.js';

/** Layout constants in CSS pixels. */
const LAYOUT = {
    padding: 12,
    statsWidth: 150,
    controlsWidth: 190,
    chartHeight: 110,
    buttonHeight: 40,
    buttonGap: 10,
    speedButtonHeight: 36,
    narrowBreakpoint: 900
};

/**
 * Main scene owning the full app window (R2, AC 5).
 *
 * Renders the Wa-Tor world, statistics, controls, and population
 * history chart with Phaser-native `Graphics`, text, and input only
 * (R13-R19). The simulation engine itself stays Phaser-free (R3).
 */
export default class SimulationScene extends Phaser.Scene {
    /**
     * Create the simulation scene.
     */
    constructor() {
        super('SimulationScene');
        this.simulation = null;
        this.running = true;
        this.speed = CONFIG.defaultSpeed;
        this.accumulatorMs = 0;
        this.worldGraphics = null;
        this.chartGraphics = null;
        this.panelGraphics = null;
        this.statTexts = {};
        this.playPauseButton = null;
        this.stepButton = null;
        this.resetButton = null;
        this.speedButtons = [];
        this.layoutRegions = null;
    }

    /**
     * Build the simulation, UI objects, and initial layout (R1, R14).
     */
    create() {
        this.simulation = new WatorSimulation(CONFIG);
        this.running = true;
        this.speed = CONFIG.defaultSpeed;
        this.accumulatorMs = 0;

        this.panelGraphics = this.add.graphics();
        this.worldGraphics = this.add.graphics();
        this.chartGraphics = this.add.graphics();

        const textStyle = {
            fontFamily: 'Arial, sans-serif',
            fontSize: '16px',
            color: CONFIG.colors.text
        };
        this.statTexts.chronon = this.add.text(0, 0, '', textStyle);
        this.statTexts.fish = this.add.text(0, 0, '', textStyle);
        this.statTexts.sharks = this.add.text(0, 0, '', textStyle);
        this.statTexts.status = this.add.text(0, 0, '', textStyle);

        this.playPauseButton = new PhaserButton(
            this, 0, 0, LAYOUT.controlsWidth, LAYOUT.buttonHeight, 'Pause',
            () => this.togglePlayPause()
        );
        this.stepButton = new PhaserButton(
            this, 0, 0, LAYOUT.controlsWidth, LAYOUT.buttonHeight, 'Step',
            () => this.stepOnce()
        );
        this.resetButton = new PhaserButton(
            this, 0, 0, LAYOUT.controlsWidth, LAYOUT.buttonHeight, 'Reset',
            () => this.resetSimulation()
        );

        this.speedButtons = CONFIG.speeds.map((speed) => {
            const button = new PhaserButton(
                this, 0, 0, 40, LAYOUT.speedButtonHeight, `${speed}x`,
                () => this.selectSpeed(speed)
            );
            button.speedValue = speed;
            button.setSelected(speed === this.speed);
            return button;
        });

        this.scale.on('resize', () => this.layout());
        this.layout();
        this.refreshUI();
    }

    /**
     * Advance the simulation according to the selected speed (R18, AC 48).
     *
     * Uses an accumulator with clamped delta so a hidden or throttled
     * tab causes no catch-up burst (R18, AC 49).
     *
     * @param {number} time - Current time in ms.
     * @param {number} delta - Time since last frame in ms.
     */
    update(time, delta) {
        if (!this.simulation || !this.running || this.simulation.terminal) {
            return;
        }
        const clampedDelta = Math.min(delta, 250);
        this.accumulatorMs += clampedDelta;
        const stepMs = 1000 / this.speed;
        let advanced = false;
        let guard = 0;
        while (this.accumulatorMs >= stepMs && guard < 120) {
            this.simulation.step();
            this.accumulatorMs -= stepMs;
            advanced = true;
            guard++;
            if (this.simulation.terminal) {
                this.running = false;
                this.accumulatorMs = 0;
                break;
            }
        }
        if (advanced) {
            this.refreshUI();
        }
    }

    /**
     * Recompute regions and reposition all UI for the current window size (R19, AC 8, 9, 51, 52).
     *
     * Wide windows place stats left, world center, controls right, and
     * the chart across the bottom. Narrow windows stack stats on top,
     * world in the middle preserving aspect ratio, and controls below.
     * Grid dimensions never change on resize.
     */
    layout() {
        const width = this.scale.width;
        const height = this.scale.height;
        const pad = LAYOUT.padding;
        const chartHeight = LAYOUT.chartHeight;
        const narrow = width < LAYOUT.narrowBreakpoint;

        let statsRect;
        let worldRect;
        let controlsRect;
        let chartRect;

        if (narrow) {
            const statsHeight = 92;
            const controlsHeight = 150;
            statsRect = { x: pad, y: pad, width: width - pad * 2, height: statsHeight };
            chartRect = { x: pad, y: height - pad - chartHeight, width: width - pad * 2, height: chartHeight };
            controlsRect = {
                x: pad,
                y: height - pad - chartHeight - LAYOUT.buttonGap - controlsHeight,
                width: width - pad * 2,
                height: controlsHeight
            };
            worldRect = {
                x: pad,
                y: pad + statsHeight + LAYOUT.buttonGap,
                width: width - pad * 2,
                height: controlsRect.y - (pad + statsHeight + LAYOUT.buttonGap) - LAYOUT.buttonGap
            };
        } else {
            const middleHeight = height - pad * 2 - chartHeight - LAYOUT.buttonGap;
            statsRect = { x: pad, y: pad, width: LAYOUT.statsWidth, height: middleHeight };
            controlsRect = {
                x: width - pad - LAYOUT.controlsWidth,
                y: pad,
                width: LAYOUT.controlsWidth,
                height: middleHeight
            };
            worldRect = {
                x: pad + LAYOUT.statsWidth + LAYOUT.buttonGap,
                y: pad,
                width: width - pad * 2 - LAYOUT.statsWidth - LAYOUT.controlsWidth - LAYOUT.buttonGap * 2,
                height: middleHeight
            };
            chartRect = {
                x: pad,
                y: height - pad - chartHeight,
                width: width - pad * 2,
                height: chartHeight
            };
        }

        // Center the world rect content preserving grid aspect ratio (R19).
        const cols = this.simulation ? this.simulation.width : CONFIG.gridWidth;
        const rows = this.simulation ? this.simulation.height : CONFIG.gridHeight;
        const cell = Math.min(worldRect.width / cols, worldRect.height / rows);
        const worldW = cell * cols;
        const worldH = cell * rows;
        const worldX = worldRect.x + (worldRect.width - worldW) / 2;
        const worldY = worldRect.y + (worldRect.height - worldH) / 2;

        this.layoutRegions = {
            statsRect,
            controlsRect,
            chartRect,
            world: { x: worldX, y: worldY, width: worldW, height: worldH, cell }
        };

        this.positionStats(statsRect, narrow);
        this.positionControls(controlsRect, narrow);
        this.drawPanels();
        this.renderWorld();
        this.renderChart();
    }

    /**
     * Position the four stat texts inside the stats region (R14, AC 30).
     *
     * @param {Object} rect - Stats region.
     * @param {boolean} narrow - Whether narrow layout is active.
     */
    positionStats(rect, narrow) {
        const lineHeight = 24;
        if (narrow) {
            const colWidth = rect.width / 2;
            this.statTexts.chronon.setPosition(rect.x + 8, rect.y + 8);
            this.statTexts.fish.setPosition(rect.x + colWidth + 8, rect.y + 8);
            this.statTexts.sharks.setPosition(rect.x + 8, rect.y + 8 + lineHeight);
            this.statTexts.status.setPosition(rect.x + colWidth + 8, rect.y + 8 + lineHeight);
        } else {
            this.statTexts.chronon.setPosition(rect.x + 8, rect.y + 8);
            this.statTexts.fish.setPosition(rect.x + 8, rect.y + 8 + lineHeight);
            this.statTexts.sharks.setPosition(rect.x + 8, rect.y + 8 + lineHeight * 2);
            this.statTexts.status.setPosition(rect.x + 8, rect.y + 8 + lineHeight * 3);
        }
    }

    /**
     * Position action and speed buttons inside the controls region (R14, AC 31-33).
     *
     * @param {Object} rect - Controls region.
     * @param {boolean} narrow - Whether narrow layout is active.
     */
    positionControls(rect, narrow) {
        const gap = LAYOUT.buttonGap;
        const btnH = LAYOUT.buttonHeight;
        if (narrow) {
            const actionWidth = (rect.width - gap * 2) / 3;
            this.playPauseButton.setSize(actionWidth, btnH);
            this.stepButton.setSize(actionWidth, btnH);
            this.resetButton.setSize(actionWidth, btnH);
            this.playPauseButton.setPosition(rect.x, rect.y);
            this.stepButton.setPosition(rect.x + actionWidth + gap, rect.y);
            this.resetButton.setPosition(rect.x + (actionWidth + gap) * 2, rect.y);
            const speedY = rect.y + btnH + gap;
            const speedWidth = (rect.width - gap * 4) / 5;
            this.speedButtons.forEach((button, i) => {
                button.setSize(speedWidth, LAYOUT.speedButtonHeight);
                button.setPosition(rect.x + i * (speedWidth + gap), speedY);
            });
        } else {
            const width = rect.width;
            this.playPauseButton.setSize(width, btnH);
            this.stepButton.setSize(width, btnH);
            this.resetButton.setSize(width, btnH);
            this.playPauseButton.setPosition(rect.x, rect.y + 8);
            this.stepButton.setPosition(rect.x, rect.y + 8 + btnH + gap);
            this.resetButton.setPosition(rect.x, rect.y + 8 + (btnH + gap) * 2);
            const speedY = rect.y + 8 + (btnH + gap) * 3 + gap;
            const speedWidth = (width - gap * 4) / 5;
            this.speedButtons.forEach((button, i) => {
                button.setSize(speedWidth, LAYOUT.speedButtonHeight);
                button.setPosition(rect.x + i * (speedWidth + gap), speedY);
            });
        }
    }

    /**
     * Draw panel backgrounds behind stats, controls, and chart (R14, R17).
     */
    drawPanels() {
        const g = this.panelGraphics;
        const regions = this.layoutRegions;
        g.clear();
        g.fillStyle(CONFIG.colors.panelBackground, 1);
        g.fillRect(regions.statsRect.x, regions.statsRect.y, regions.statsRect.width, regions.statsRect.height);
        g.fillRect(regions.controlsRect.x, regions.controlsRect.y, regions.controlsRect.width, regions.controlsRect.height);
        g.fillStyle(CONFIG.colors.chartBackground, 1);
        g.fillRect(regions.chartRect.x, regions.chartRect.y, regions.chartRect.width, regions.chartRect.height);
    }

    /**
     * Draw the world from the flat grid using `Graphics` circles (R13, AC 28, 50).
     *
     * Empty water is the background; fish are green circles and sharks
     * are larger blue circles. No grid lines, sprites, or animation.
     */
    renderWorld() {
        if (!this.simulation || !this.layoutRegions) {
            return;
        }
        const g = this.worldGraphics;
        const world = this.layoutRegions.world;
        const sim = this.simulation;
        g.clear();
        g.fillStyle(CONFIG.colors.water, 1);
        g.fillRect(world.x, world.y, world.width, world.height);

        const fishRadius = Math.max(1, world.cell * 0.35);
        const sharkRadius = Math.max(1.5, world.cell * 0.45);

        for (let index = 0; index < sim.grid.length; index++) {
            const id = sim.grid[index];
            if (id === -1) {
                continue;
            }
            const entity = sim.entities.get(id);
            if (!entity) {
                continue;
            }
            const cx = world.x + (index % sim.width) * world.cell + world.cell / 2;
            const cy = world.y + Math.floor(index / sim.width) * world.cell + world.cell / 2;
            if (entity instanceof Fish) {
                g.fillStyle(CONFIG.colors.fish, 1);
                g.fillCircle(cx, cy, fishRadius);
            } else {
                g.fillStyle(CONFIG.colors.shark, 1);
                g.fillCircle(cx, cy, sharkRadius);
            }
        }
    }

    /**
     * Draw fish and shark population lines in the bottom chart (R17, AC 44-47).
     *
     * Lines use the world green/blue colors with no titles or labels.
     */
    renderChart() {
        if (!this.simulation || !this.layoutRegions) {
            return;
        }
        const g = this.chartGraphics;
        const rect = this.layoutRegions.chartRect;
        const history = this.simulation.history;
        g.clear();
        if (history.length < 2) {
            return;
        }
        let maxPop = 1;
        for (const sample of history) {
            maxPop = Math.max(maxPop, sample.fish, sample.sharks);
        }
        const drawLine = (key, color) => {
            g.lineStyle(2, color, 1);
            g.beginPath();
            history.forEach((sample, i) => {
                const x = rect.x + (i / (CONFIG.historyWindow - 1)) * rect.width;
                const y = rect.y + rect.height - (sample[key] / maxPop) * (rect.height - 8) - 4;
                if (i === 0) {
                    g.moveTo(x, y);
                } else {
                    g.lineTo(x, y);
                }
            });
            g.strokePath();
        };
        drawLine('fish', CONFIG.colors.fish);
        drawLine('sharks', CONFIG.colors.shark);
    }

    /**
     * Refresh stat texts and control enabled/selected states (R15, R16).
     */
    refreshUI() {
        const sim = this.simulation;
        this.statTexts.chronon.setText(`Chronon: ${sim.chronon}`);
        this.statTexts.fish.setText(`Fish: ${sim.fishCount}`);
        this.statTexts.sharks.setText(`Sharks: ${sim.sharkCount}`);
        const status = sim.terminal ? sim.status : (this.running ? 'Running' : 'Paused');
        this.statTexts.status.setText(`Status: ${status}`);

        this.playPauseButton.setLabel(this.running ? 'Pause' : 'Play');
        this.playPauseButton.setEnabled(!sim.terminal);
        this.stepButton.setEnabled(!this.running && !sim.terminal);
        this.speedButtons.forEach((button) => {
            button.setSelected(button.speedValue === this.speed);
        });
        this.renderWorld();
        this.renderChart();
    }

    /**
     * Toggle between running and paused (R15, R16).
     */
    togglePlayPause() {
        if (this.simulation.terminal) {
            return;
        }
        this.running = !this.running;
        this.accumulatorMs = 0;
        this.refreshUI();
    }

    /**
     * Advance exactly one chronon while paused (R15, AC 35).
     */
    stepOnce() {
        if (this.running || this.simulation.terminal) {
            return;
        }
        this.simulation.step();
        this.refreshUI();
    }

    /**
     * Reset to a new random world and resume running (R15, AC 36).
     */
    resetSimulation() {
        this.simulation.reset();
        this.running = true;
        this.accumulatorMs = 0;
        this.refreshUI();
    }

    /**
     * Select a playback speed without resuming when paused (R15, AC 34, 35).
     *
     * @param {number} speed - Chronons per second.
     */
    selectSpeed(speed) {
        this.speed = speed;
        this.accumulatorMs = 0;
        this.refreshUI();
    }
}
