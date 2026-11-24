import {
    COLOR_CONFIG,
    RENDER_CONFIG,
    SIMULATION_CONFIG,
    SPEED_CONFIG
} from '../config.js';
import { Fish } from '../simulation/Fish.js';
import { Shark } from '../simulation/Shark.js';
import { SIMULATION_STATUS, WatorSimulation } from '../simulation/WatorSimulation.js';
import { ControlPanel } from '../ui/ControlPanel.js';
import { LayoutManager } from '../ui/LayoutManager.js';
import { PopulationChart } from '../ui/PopulationChart.js';
import { StatsPanel } from '../ui/StatsPanel.js';

/**
 * Primary Phaser 4 scene owning the Wa-Tor world `Graphics` renderer,
 * live stats panel, playback/speed controls, rolling population history chart,
 * and responsive resize reflow.
 *
 * Traces to: PUI-01, PUI-02, PUI-03, PUI-04, PUI-05, PUI-06, PUI-07
 */
export class SimulationScene extends Phaser.Scene {
    constructor() {
        super({ key: 'SimulationScene' });
        this.simulation = null;
        this.layoutManager = null;
        this.statsPanel = null;
        this.controlPanel = null;
        this.populationChart = null;
        this.worldGraphics = null;
        this.layout = null;
        this.isRunning = true;
        this.speed = SPEED_CONFIG.defaultSpeed;
        this.accumulatorMs = 0;
    }

    /**
     * Initializes the simulation engine, Phaser UI panels, resize listener,
     * and performs the initial render in a running state at default speed (`10x`).
     *
     * @returns {void}
     */
    create() {
        this.simulation = new WatorSimulation(SIMULATION_CONFIG);
        this.layoutManager = new LayoutManager();
        this.worldGraphics = this.add.graphics();
        this.statsPanel = new StatsPanel(this);
        this.populationChart = new PopulationChart(this);
        this.controlPanel = new ControlPanel(this, {
            onSpeedSelect: (newSpeed) => this.#handleSpeedSelect(newSpeed),
            onTogglePlay: () => this.#handleTogglePlay(),
            onStep: () => this.#handleStep(),
            onReset: () => this.#handleReset()
        });

        this.isRunning = !this.simulation.isTerminal;
        this.speed = SPEED_CONFIG.defaultSpeed;
        this.accumulatorMs = 0;

        this.scale.on('resize', this.#handleResize, this);
        this.#applyLayout(this.scale.width, this.scale.height);
        this.#renderAll();
    }

    /**
     * Advances the simulation according to the selected chronons-per-second speed,
     * clamping frame delta so hidden/throttled tabs do not burst catch-up chronons.
     *
     * @param {number} _time Total elapsed time in ms.
     * @param {number} delta Frame delta time in ms.
     * @returns {void}
     */
    update(_time, delta) {
        if (!this.isRunning || this.simulation.isTerminal) {
            return;
        }

        const clampedDelta = Math.min(delta, SPEED_CONFIG.maxFrameDeltaMs);
        this.accumulatorMs += clampedDelta;
        const stepIntervalMs = 1000 / this.speed;
        let stepped = false;

        while (this.accumulatorMs >= stepIntervalMs && !this.simulation.isTerminal) {
            this.accumulatorMs -= stepIntervalMs;
            this.simulation.step();
            stepped = true;
        }

        if (this.simulation.isTerminal) {
            this.isRunning = false;
            this.accumulatorMs = 0;
        }

        if (stepped) {
            this.#renderAll();
        }
    }

    #handleResize(gameSize) {
        this.#applyLayout(gameSize.width, gameSize.height);
        this.#renderAll();
    }

    #applyLayout(width, height) {
        this.layout = this.layoutManager.compute(
            width,
            height,
            this.simulation.width,
            this.simulation.height
        );
        this.statsPanel.setBounds(this.layout.stats);
        this.controlPanel.setBounds(this.layout.controls);
        this.populationChart.setBounds(this.layout.chart);
    }

    #handleSpeedSelect(newSpeed) {
        this.speed = newSpeed;
        this.accumulatorMs = 0;
        this.controlPanel.updateState(
            this.isRunning,
            this.simulation.isTerminal,
            this.speed
        );
    }

    #handleTogglePlay() {
        if (this.simulation.isTerminal) {
            return;
        }
        this.isRunning = !this.isRunning;
        this.accumulatorMs = 0;
        this.#syncUI();
    }

    #handleStep() {
        if (this.isRunning || this.simulation.isTerminal) {
            return;
        }
        this.simulation.step();
        if (this.simulation.isTerminal) {
            this.isRunning = false;
        }
        this.#renderAll();
    }

    #handleReset() {
        this.simulation.reset();
        this.isRunning = !this.simulation.isTerminal;
        this.accumulatorMs = 0;
        this.#renderAll();
    }

    #renderAll() {
        this.#renderWorld();
        this.#syncUI();
    }

    #syncUI() {
        const displayStatus = this.simulation.isTerminal
            ? this.simulation.status
            : this.isRunning
              ? SIMULATION_STATUS.RUNNING
              : SIMULATION_STATUS.PAUSED;

        this.statsPanel.update(
            this.simulation.chronon,
            this.simulation.fishCount,
            this.simulation.sharkCount,
            displayStatus
        );
        this.controlPanel.updateState(
            this.isRunning,
            this.simulation.isTerminal,
            this.speed
        );
        this.populationChart.render(this.simulation.history);
    }

    #renderWorld() {
        if (!this.layout) {
            return;
        }
        const { x, y, width, height, cellSize } = this.layout.world;
        const g = this.worldGraphics;
        const gridW = this.simulation.width;

        g.clear();
        g.fillStyle(COLOR_CONFIG.waterBackground, 1);
        g.fillRect(x, y, width, height);
        g.lineStyle(1, COLOR_CONFIG.worldBorder, 1);
        g.strokeRect(x, y, width, height);

        const fishRadius = Math.max(1, cellSize * RENDER_CONFIG.fishRadiusRatio);
        const sharkRadius = Math.max(1.3, cellSize * RENDER_CONFIG.sharkRadiusRatio);

        g.fillStyle(COLOR_CONFIG.fish, 1);
        for (const entity of this.simulation.entities.values()) {
            if (entity instanceof Fish) {
                const col = entity.position % gridW;
                const row = Math.floor(entity.position / gridW);
                const cx = x + (col + 0.5) * cellSize;
                const cy = y + (row + 0.5) * cellSize;
                g.fillCircle(cx, cy, fishRadius);
            }
        }

        g.fillStyle(COLOR_CONFIG.shark, 1);
        for (const entity of this.simulation.entities.values()) {
            if (entity instanceof Shark) {
                const col = entity.position % gridW;
                const row = Math.floor(entity.position / gridW);
                const cx = x + (col + 0.5) * cellSize;
                const cy = y + (row + 0.5) * cellSize;
                g.fillCircle(cx, cy, sharkRadius);
            }
        }
    }
}
