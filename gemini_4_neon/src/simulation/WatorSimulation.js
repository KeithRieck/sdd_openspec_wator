import Random from './Random.js';
import Fish from './Fish.js';
import Shark from './Shark.js';

/** Marker value for an unoccupied cell in the flat grid array (PRD AC #27a). */
export const EMPTY_CELL = 0;

/**
 * Framework-independent Wa-Tor predator-prey cellular automaton engine (PRD AC #4).
 *
 * Manages a toroidal rectangular grid stored as a flat `Int32Array` synchronized
 * with a `Map` of `Entity` instances (`Fish` and `Shark`), executes randomized
 * chronon steps, tracks rolling population history, and detects extinction states.
 */
export default class WatorSimulation {
    /**
     * Create and initialize a new Wa-Tor simulation.
     *
     * @param {Object} options - Simulation parameters (typically from `CONFIG`).
     * @param {number} options.width - Grid width in columns (PRD AC #6).
     * @param {number} options.height - Grid height in rows (PRD AC #6).
     * @param {number} options.fishDensity - Initial fraction of cells with fish (PRD AC #7).
     * @param {number} options.sharkDensity - Initial fraction of cells with sharks (PRD AC #7).
     * @param {number} options.fishBreedTime - Chronons before a fish can breed.
     * @param {number} options.sharkBreedTime - Chronons before a shark can breed.
     * @param {number} options.initialSharkEnergy - Starting energy for sharks.
     * @param {number} options.sharkEnergyGain - Energy gained when eating a fish.
     * @param {number} options.sharkEnergyCostPerChronon - Energy lost per chronon.
     * @param {number} options.historyLength - Rolling history window size (PRD AC #45).
     */
    constructor(options) {
        this.width = options.width;
        this.height = options.height;
        this.cellCount = this.width * this.height;
        this.fishDensity = options.fishDensity;
        this.sharkDensity = options.sharkDensity;
        this.fishBreedTime = options.fishBreedTime;
        this.sharkBreedTime = options.sharkBreedTime;
        this.initialSharkEnergy = options.initialSharkEnergy;
        this.sharkEnergyGain = options.sharkEnergyGain;
        this.sharkEnergyCostPerChronon = options.sharkEnergyCostPerChronon;
        this.historyLength = options.historyLength;

        // Single RNG for the entire simulation (PRD AC #61)
        this.rng = new Random();

        // Flat grid array storing entity ID or EMPTY_CELL (PRD AC #27, #27a)
        this.grid = new Int32Array(this.cellCount);
        /** @type {Map<number, import('./Entity.js').default>} */
        this.entities = new Map();

        this.nextEntityId = 1;
        this.chronon = 0;
        this.fishCount = 0;
        this.sharkCount = 0;
        /** @type {Array<{fish: number, sharks: number}>} */
        this.history = [];
        /** @type {string|null} */
        this.terminalStatus = null;

        this.reset();
    }

    /**
     * Reset the simulation to a fresh random world at chronon 0 (PRD AC #6, #7, #36).
     */
    reset() {
        this.grid.fill(EMPTY_CELL);
        this.entities.clear();
        this.nextEntityId = 1;
        this.chronon = 0;
        this.fishCount = 0;
        this.sharkCount = 0;
        this.history = [];
        this.terminalStatus = null;

        // Build and shuffle all cell indices to populate exact target densities without overlap
        const indices = new Array(this.cellCount);
        for (let i = 0; i < this.cellCount; i++) {
            indices[i] = i;
        }
        this.rng.shuffle(indices);

        const targetFish = Math.floor(this.cellCount * this.fishDensity);
        const targetSharks = Math.min(
            Math.floor(this.cellCount * this.sharkDensity),
            this.cellCount - targetFish
        );

        let cursor = 0;
        for (let i = 0; i < targetFish; i++, cursor++) {
            this.spawnFish(indices[cursor]);
        }
        for (let i = 0; i < targetSharks; i++, cursor++) {
            this.spawnShark(indices[cursor]);
        }

        this._recordHistory();
        this._updateTerminalStatus();
    }

    /**
     * Advance the simulation by exactly one chronon (PRD AC #11-#13, #37-#40, #45).
     *
     * Collects current entity IDs, randomizes their order, and lets each surviving
     * entity act at most once. Newborns created during this chronon are not in the
     * snapshot and therefore wait until the next chronon (AC #12). Entities that die
     * or are eaten before their turn are skipped (AC #13).
     *
     * @returns {boolean} True if the chronon advanced, false if already terminal.
     */
    step() {
        if (this.terminalStatus !== null) {
            return false;
        }

        const turnOrder = Array.from(this.entities.keys());
        this.rng.shuffle(turnOrder);

        for (let i = 0; i < turnOrder.length; i++) {
            const id = turnOrder[i];
            const entity = this.entities.get(id);
            if (!entity) {
                continue;
            }
            entity.act(this);
        }

        this.chronon += 1;
        this._recordHistory();
        this._updateTerminalStatus();
        return true;
    }

    /**
     * Return the four orthogonal neighbor indices (N, E, S, W) with toroidal wrapping (PRD AC #10).
     *
     * @param {number} index - Flat grid index of the center cell.
     * @returns {number[]} Array of 4 flat grid indices [north, east, south, west].
     */
    getNeighborIndices(index) {
        const x = index % this.width;
        const y = (index - x) / this.width;

        const northY = (y - 1 + this.height) % this.height;
        const southY = (y + 1) % this.height;
        const eastX = (x + 1) % this.width;
        const westX = (x - 1 + this.width) % this.width;

        return [
            northY * this.width + x,
            y * this.width + eastX,
            southY * this.width + x,
            y * this.width + westX
        ];
    }

    /**
     * Find all unoccupied orthogonal neighbor cell indices (PRD AC #10, #14, #22).
     *
     * @param {number} index - Flat grid index of the center cell.
     * @returns {number[]} Array of empty neighbor indices.
     */
    getEmptyNeighbors(index) {
        const neighbors = this.getNeighborIndices(index);
        const result = [];
        for (let i = 0; i < 4; i++) {
            if (this.grid[neighbors[i]] === EMPTY_CELL) {
                result.push(neighbors[i]);
            }
        }
        return result;
    }

    /**
     * Find all orthogonal neighbor cell indices occupied by a fish (PRD AC #10, #20).
     *
     * @param {number} index - Flat grid index of the center cell.
     * @returns {number[]} Array of neighbor indices containing fish.
     */
    getFishNeighbors(index) {
        const neighbors = this.getNeighborIndices(index);
        const result = [];
        for (let i = 0; i < 4; i++) {
            const id = this.grid[neighbors[i]];
            if (id !== EMPTY_CELL) {
                const entity = this.entities.get(id);
                if (entity && entity.type === 'fish') {
                    result.push(neighbors[i]);
                }
            }
        }
        return result;
    }

    /**
     * Return the entity occupying a given flat grid index, or null if empty.
     *
     * @param {number} index - Flat grid index.
     * @returns {import('./Entity.js').default|null} Occupying entity or null.
     */
    getEntityAt(index) {
        const id = this.grid[index];
        if (id === EMPTY_CELL) {
            return null;
        }
        return this.entities.get(id) || null;
    }

    /**
     * Spawn a new Fish at an empty cell, keeping grid and entity map consistent (PRD AC #27c).
     *
     * @param {number} index - Flat grid index where the fish is placed.
     * @returns {Fish} Newly created Fish instance.
     */
    spawnFish(index) {
        const id = this.nextEntityId++;
        const fish = new Fish(id, index, this.fishBreedTime);
        this.grid[index] = id;
        this.entities.set(id, fish);
        this.fishCount += 1;
        return fish;
    }

    /**
     * Spawn a new Shark at an empty cell with `initialSharkEnergy` (PRD AC #24, #27c).
     *
     * @param {number} index - Flat grid index where the shark is placed.
     * @returns {Shark} Newly created Shark instance.
     */
    spawnShark(index) {
        const id = this.nextEntityId++;
        const shark = new Shark(id, index, this.sharkBreedTime, this.initialSharkEnergy);
        this.grid[index] = id;
        this.entities.set(id, shark);
        this.sharkCount += 1;
        return shark;
    }

    /**
     * Move an entity from its current cell to a target cell, maintaining consistency (PRD AC #27b, #27c).
     *
     * @param {import('./Entity.js').default} entity - Entity to move.
     * @param {number} targetIndex - Destination flat grid index.
     */
    moveEntity(entity, targetIndex) {
        this.grid[entity.position] = EMPTY_CELL;
        this.grid[targetIndex] = entity.id;
        entity.position = targetIndex;
    }

    /**
     * Remove an entity from the grid and entity map, updating population counts (PRD AC #27c).
     *
     * @param {import('./Entity.js').default} entity - Entity to remove.
     */
    removeEntity(entity) {
        if (this.grid[entity.position] === entity.id) {
            this.grid[entity.position] = EMPTY_CELL;
        }
        if (this.entities.delete(entity.id)) {
            if (entity.type === 'fish') {
                this.fishCount -= 1;
            } else if (entity.type === 'shark') {
                this.sharkCount -= 1;
            }
        }
    }

    /**
     * Check whether the simulation has reached a terminal extinction state (PRD AC #37).
     *
     * @returns {boolean} True if fish or sharks (or both) are extinct.
     */
    isTerminal() {
        return this.terminalStatus !== null;
    }

    /**
     * Append the current population counts to the rolling history buffer (PRD AC #45).
     *
     * @private
     */
    _recordHistory() {
        this.history.push({
            fish: this.fishCount,
            sharks: this.sharkCount
        });
        if (this.history.length > this.historyLength) {
            this.history.shift();
        }
    }

    /**
     * Evaluate and set terminal extinction status if applicable (PRD AC #37-#40).
     *
     * @private
     */
    _updateTerminalStatus() {
        if (this.fishCount === 0 && this.sharkCount === 0) {
            this.terminalStatus = 'Ecosystem collapsed';
        } else if (this.sharkCount === 0) {
            this.terminalStatus = 'Sharks extinct';
        } else if (this.fishCount === 0) {
            this.terminalStatus = 'Fish extinct';
        } else {
            this.terminalStatus = null;
        }
    }
}
