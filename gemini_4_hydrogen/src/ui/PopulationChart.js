import { COLOR_CONFIG, RENDER_CONFIG, SIMULATION_CONFIG } from '../config.js';

/**
 * Renders the rolling 500-chronon fish and shark population history horizontally
 * across the bottom of the window using Phaser `Graphics` polylines scaled dynamically
 * to the maximum population in the current window, with zero title or axis labels.
 *
 * Traces to: PUI-06
 */
export class PopulationChart {
    /**
     * @param {Phaser.Scene} scene Owning Phaser scene.
     */
    constructor(scene) {
        this.graphics = scene.add.graphics();
        this.bounds = { x: 0, y: 0, width: 400, height: 120 };
        this.lastHistory = [];
    }

    /**
     * Updates the chart bounding rectangle and re-renders the current history.
     *
     * @param {{x: number, y: number, width: number, height: number}} rect Target bounds.
     * @returns {void}
     */
    setBounds(rect) {
        this.bounds = rect;
        this.render(this.lastHistory);
    }

    /**
     * Draws the chart frame and green/blue population polylines with no text labels.
     *
     * @param {Array<{chronon: number, fish: number, sharks: number}>} history Rolling samples.
     * @returns {void}
     */
    render(history) {
        this.lastHistory = history;
        const { x, y, width, height } = this.bounds;
        const g = this.graphics;

        g.clear();
        g.fillStyle(COLOR_CONFIG.chartBackground, 1);
        g.fillRoundedRect(x, y, width, height, 8);
        g.lineStyle(1, COLOR_CONFIG.chartBorder, 1);
        g.strokeRoundedRect(x, y, width, height, 8);

        const padX = 10;
        const padY = 10;
        const plotW = Math.max(10, width - padX * 2);
        const plotH = Math.max(10, height - padY * 2);
        const plotX = x + padX;
        const plotY = y + padY;

        // Subtle horizontal reference lines without any text labels.
        g.lineStyle(1, COLOR_CONFIG.chartGridLine, 0.7);
        for (let i = 1; i <= 3; i += 1) {
            const lineY = plotY + (plotH * i) / 4;
            g.beginPath();
            g.moveTo(plotX, lineY);
            g.lineTo(plotX + plotW, lineY);
            g.strokePath();
        }

        if (!history || history.length === 0) {
            return;
        }

        let maxCount = RENDER_CONFIG.minChartScaleFloor;
        for (let i = 0; i < history.length; i += 1) {
            const sample = history[i];
            if (sample.fish > maxCount) {
                maxCount = sample.fish;
            }
            if (sample.sharks > maxCount) {
                maxCount = sample.sharks;
            }
        }

        const capacity = Math.max(1, SIMULATION_CONFIG.historyLength - 1);
        const stepX = history.length > 1 ? plotW / Math.max(capacity, history.length - 1) : 0;

        this.#drawSeries(g, history, 'fish', COLOR_CONFIG.fish, plotX, plotY, plotH, stepX, maxCount);
        this.#drawSeries(g, history, 'sharks', COLOR_CONFIG.shark, plotX, plotY, plotH, stepX, maxCount);
    }

    #drawSeries(g, history, key, color, plotX, plotY, plotH, stepX, maxCount) {
        if (history.length === 1) {
            const py = plotY + plotH - (history[0][key] / maxCount) * plotH;
            g.fillStyle(color, 1);
            g.fillCircle(plotX, py, 2.5);
            return;
        }

        g.lineStyle(2, color, 1);
        g.beginPath();
        for (let i = 0; i < history.length; i += 1) {
            const px = plotX + i * stepX;
            const py = plotY + plotH - (history[i][key] / maxCount) * plotH;
            if (i === 0) {
                g.moveTo(px, py);
            } else {
                g.lineTo(px, py);
            }
        }
        g.strokePath();
    }
}
