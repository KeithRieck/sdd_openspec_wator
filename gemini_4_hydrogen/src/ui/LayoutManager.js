import { LAYOUT_CONFIG } from '../config.js';

/**
 * Computes responsive bounding rectangles for the stats panel, centered aspect-preserved
 * Wa-Tor world, control panel, and bottom population history chart.
 *
 * Traces to: PUI-03, PWA-02
 */
export class LayoutManager {
    /**
     * Computes layout rectangles for wide (`Stats | World | Controls` + bottom `Chart`)
     * or compact/tablet viewports (`World` top, `Stats + Controls` middle, `Chart` bottom).
     *
     * @param {number} viewportWidth Current canvas width in CSS pixels.
     * @param {number} viewportHeight Current canvas height in CSS pixels.
     * @param {number} gridWidth Simulation grid columns.
     * @param {number} gridHeight Simulation grid rows.
     * @returns {{
     *   mode: 'wide'|'compact',
     *   stats: {x: number, y: number, width: number, height: number},
     *   world: {x: number, y: number, width: number, height: number, cellSize: number},
     *   controls: {x: number, y: number, width: number, height: number},
     *   chart: {x: number, y: number, width: number, height: number}
     * }} Layout rectangles and cell size.
     */
    compute(viewportWidth, viewportHeight, gridWidth, gridHeight) {
        const pad = LAYOUT_CONFIG.padding;
        const gap = LAYOUT_CONFIG.gap;
        const innerW = Math.max(320, viewportWidth - pad * 2);
        const innerH = Math.max(320, viewportHeight - pad * 2);

        if (viewportWidth >= LAYOUT_CONFIG.wideMinWidth) {
            return this.#computeWide(pad, gap, innerW, innerH, gridWidth, gridHeight);
        }
        return this.#computeCompact(pad, gap, innerW, innerH, gridWidth, gridHeight);
    }

    #computeWide(pad, gap, innerW, innerH, gridWidth, gridHeight) {
        const chartH = Math.min(LAYOUT_CONFIG.chartHeightWide, Math.floor(innerH * 0.24));
        const topH = Math.max(160, innerH - chartH - gap);

        const sideW = Math.max(
            LAYOUT_CONFIG.sidePanelMinWidth,
            Math.min(LAYOUT_CONFIG.sidePanelMaxWidth, Math.floor(innerW * 0.2))
        );
        const availWorldW = Math.max(120, innerW - sideW * 2 - gap * 2);
        const worldRect = this.#fitAspectRect(
            pad + sideW + gap,
            pad,
            availWorldW,
            topH,
            gridWidth,
            gridHeight
        );

        return {
            mode: 'wide',
            stats: { x: pad, y: pad, width: sideW, height: topH },
            world: worldRect,
            controls: { x: pad + innerW - sideW, y: pad, width: sideW, height: topH },
            chart: { x: pad, y: pad + topH + gap, width: innerW, height: chartH }
        };
    }

    #computeCompact(pad, gap, innerW, innerH, gridWidth, gridHeight) {
        const chartH = Math.min(LAYOUT_CONFIG.chartHeightCompact, Math.floor(innerH * 0.16));
        const midH = Math.max(LAYOUT_CONFIG.compactControlsMinHeight, Math.floor(innerH * 0.27));
        const worldAvailH = Math.max(140, innerH - chartH - midH - gap * 2);

        const worldRect = this.#fitAspectRect(
            pad,
            pad,
            innerW,
            worldAvailH,
            gridWidth,
            gridHeight
        );

        const midY = pad + worldAvailH + gap;
        const statsW = Math.floor((innerW - gap) * 0.44);
        const controlsW = innerW - gap - statsW;

        return {
            mode: 'compact',
            world: worldRect,
            stats: { x: pad, y: midY, width: statsW, height: midH },
            controls: { x: pad + statsW + gap, y: midY, width: controlsW, height: midH },
            chart: { x: pad, y: midY + midH + gap, width: innerW, height: chartH }
        };
    }

    #fitAspectRect(areaX, areaY, areaW, areaH, gridWidth, gridHeight) {
        const cellSize = Math.max(1, Math.min(areaW / gridWidth, areaH / gridHeight));
        const width = cellSize * gridWidth;
        const height = cellSize * gridHeight;
        const x = areaX + (areaW - width) * 0.5;
        const y = areaY + (areaH - height) * 0.5;
        return { x, y, width, height, cellSize };
    }
}
