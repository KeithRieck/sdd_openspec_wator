import { Fish } from './Fish.js';
import { Shark } from './Shark.js';
import { Random } from './Random.js';

export const EMPTY_CELL = -1;

export const SIMULATION_STATUS = Object.freeze({
    RUNNING: 'Running',
    PAUSED: 'Paused',
    SHARKS_EXTINCT: 'Sharks extinct',
    FISH_EXTINCT: 'Fish extinct',
    ECOSYSTEM_COLLAPSED: 'Ecosystem collapsed'
});

/**
 * Framework-independent Wa-Tor cellular automaton engine.
 * Maintains a flat toroidal grid synchronized with `Entity` instances (`Fish` and `Shark`),
 * executes randomized chronon turns using a single `Random` RNG, detects terminal
 * extinction states, and records a rolling population history.
 *
 * Traces to: WSE-01, WSE-02, WSE-03, WSE-04, WSE-05, WSE-06
 */
export class WatorSimulation {
    /**
     * @param {object} config Simulation configuration constants.
     * @param {number} config.gridWidth Number of grid columns.
     * @param {number} config.gridHeight Number of grid rows.
     * @param {number} config.fishDensity Initial fish density in [0, 1].
     * @param {number} config.sharkDensity Initial shark density in [0, 1].
     * @param {number} config.fishBreedTime Chronons before a fish can breed.
     * @param {number} config.sharkBreedTime Chronons before a shark can breed.
     * @param {number} config.initialSharkEnergy Starting energy for sharks.
     * @param {number} config.sharkEnergyGain Energy gained when eating a fish.
     * @param {number} config.sharkEnergyCostPerChronon Energy lost per chronon.
     * @param {number} [config.historyLength=500] Rolling history capacity.
     * @param {Random} [random] Optional single RNG instance.
     */
    constructor(config, random = new Random()) {
        this.width = config.gridWidth;
        this.height = config.gridHeight;
        this.fishDensity = config.fishDensity;
        this.sharkDensity = config.sharkDensity;
        this.fishBreedTime = config.fishBreedTime;
        this.sharkBreedTime = config.sharkBreedTime;
        this.initialSharkEnergy = config.initialSharkEnergy;
        this.sharkEnergyGain = config.sharkEnergyGain;
        this.sharkEnergyCostPerChronon = config.sharkEnergyCostPerChronon;
        this.historyLength = config.historyLength ?? 500;
        this.random = random;

        this.grid = new Int32Array(this.width * this.height);
        this.entities = new Map();
        this.history = [];
        this.chronon = 0;
        this.fishCount = 0;
        this.sharkCount = 0;
        this.nextEntityId = 1;
        this.status = SIMULATION_STATUS.RUNNING;
        this.isTerminal = false;

        this.reset();
    }

    /**
     * Reinitializes the grid with a fresh random distribution of fish and sharks,
     * resets chronon and history, and evaluates initial terminal status.
     *
     * @returns {void}
     */
    reset() {
        const totalCells = this.width * this.height;
        this.grid.fill(EMPTY_CELL);
        this.entities.clear();
        this.history = [];
        this.chronon = 0;
        this.fishCount = 0;
        this.sharkCount = 0;
        this.nextEntityId = 1;

        const cellIndices = Array.from({ length: totalCells }, (_, idx) => idx);
        this.random.shuffle(cellIndices);

        const targetFish = Math.round(totalCells * this.fishDensity);
        const targetSharks = Math.min(
            totalCells - targetFish,
            Math.round(totalCells * this.sharkDensity)
        );

        let cursor = 0;
        for (let i = 0; i < targetFish; i += 1) {
            this.spawnFish(cellIndices[cursor]);
            cursor += 1;
        }
        for (let i = 0; i < targetSharks; i += 1) {
            this.spawnShark(cellIndices[cursor]);
            cursor += 1;
        }

        this.recordHistory();
        this.evaluateTerminalStatus();
    }

    /**
     * Advances the simulation by exactly one chronon unless already terminal.
     *
     * @returns {boolean} True if a chronon was executed; false if already terminal.
     */
    step() {
        if (this.isTerminal) {
            return false;
        }

        this.chronon += 1;
        const turnOrder = Array.from(this.entities.keys());
        this.random.shuffle(turnOrder);

        for (let i = 0; i < turnOrder.length; i += 1) {
            const entity = this.entities.get(turnOrder[i]);
            if (!entity || entity.bornChronon === this.chronon) {
                continue;
            }
            entity.act(this);
        }

        this.recordHistory();
        this.evaluateTerminalStatus();
        return true;
    }

    /**
     * Returns the 4 orthogonal neighbor indices (N, E, S, W) with toroidal wrapping.
     *
     * @param {number} index Flat grid index.
     * @returns {number[]} Array of 4 orthogonal neighbor indices.
     */
    getAdjacentIndices(index) {
        const x = index % this.width;
        const y = Math.floor(index / this.width);
        const northY = (y - 1 + this.height) % this.height;
        const southY = (y + 1) % this.height;
        const westX = (x - 1 + this.width) % this.width;
        const eastX = (x + 1) % this.width;

        return [
            northY * this.width + x,
            y * this.width + eastX,
            southY * this.width + x,
            y * this.width + westX
        ];
    }

    /**
     * Returns adjacent orthogonal cell indices that are currently unoccupied.
     *
     * @param {number} index Flat grid index.
     * @returns {number[]} Unoccupied neighbor indices.
     */
    getEmptyNeighbors(index) {
        const neighbors = this.getAdjacentIndices(index);
        const empty = [];
        for (let i = 0; i < neighbors.length; i += 1) {
            if (this.grid[neighbors[i]] === EMPTY_CELL) {
                empty.push(neighbors[i]);
            }
        }
        return empty;
    }

    /**
     * Returns adjacent orthogonal cell indices currently occupied by a Fish.
     *
     * @param {number} index Flat grid index.
     * @returns {number[]} Neighbor indices containing a Fish.
     */
    getFishNeighbors(index) {
        const neighbors = this.getAdjacentIndices(index);
        const fishIndices = [];
        for (let i = 0; i < neighbors.length; i += 1) {
            const occupant = this.getEntityAt(neighbors[i]);
            if (occupant instanceof Fish) {
                fishIndices.push(neighbors[i]);
            }
        }
        return fishIndices;
    }

    getEntityAt(index) {
        const id = this.grid[index];
        return id === EMPTY_CELL ? null : this.entities.get(id) ?? null;
    }

    /**
     * Moves an entity from its current cell to `targetIndex`, keeping grid slots consistent.
     *
     * @param {import('./Entity.js').Entity} entity Entity to move.
     * @param {number} targetIndex Destination flat grid index (must be empty).
     * @returns {void}
     */
    moveEntity(entity, targetIndex) {
        if (this.grid[entity.position] === entity.id) {
            this.grid[entity.position] = EMPTY_CELL;
        }
        entity.position = targetIndex;
        this.grid[targetIndex] = entity.id;
    }

    /**
     * Spawns a new Fish at `index` in the current chronon.
     *
     * @param {number} index Flat grid index.
     * @returns {Fish} Newly created Fish instance.
     */
    spawnFish(index) {
        const fish = new Fish(this.nextEntityId, index, this.chronon, 0);
        this.nextEntityId += 1;
        this.entities.set(fish.id, fish);
        this.grid[index] = fish.id;
        this.fishCount += 1;
        return fish;
    }

    /**
     * Spawns a new Shark at `index` in the current chronon with `initialSharkEnergy`.
     *
     * @param {number} index Flat grid index.
     * @returns {Shark} Newly created Shark instance.
     */
    spawnShark(index) {
        const shark = new Shark(
            this.nextEntityId,
            index,
            this.chronon,
            this.initialSharkEnergy,
            0
        );
        this.nextEntityId += 1;
        this.entities.set(shark.id, shark);
        this.grid[index] = shark.id;
        this.sharkCount += 1;
        return shark;
    }

    /**
     * Removes an entity from both the entity map and the flat grid.
     *
     * @param {import('./Entity.js').Entity} entity Entity to remove.
     * @returns {void}
     */
    removeEntity(entity) {
        if (!this.entities.delete(entity.id)) {
            return;
        }
        if (this.grid[entity.position] === entity.id) {
            this.grid[entity.position] = EMPTY_CELL;
        }
        if (entity instanceof Fish) {
            this.fishCount -= 1;
        } else if (entity instanceof Shark) {
            this.sharkCount -= 1;
        }
    }

    /**
     * Appends the current chronon population sample and trims to `historyLength`.
     *
     * @returns {void}
     */
    recordHistory() {
        this.history.push({
            chronon: this.chronon,
            fish: this.fishCount,
            sharks: this.sharkCount
        });
        if (this.history.length > this.historyLength) {
            this.history.shift();
        }
    }

    /**
     * Updates `isTerminal` and `status` based on current fish and shark populations.
     *
     * @returns {void}
     */
    evaluateTerminalStatus() {
        if (this.fishCount === 0 && this.sharkCount === 0) {
            this.isTerminal = true;
            this.status = SIMULATION_STATUS.ECOSYSTEM_COLLAPSED;
        } else if (this.fishCount === 0) {
            this.isTerminal = true;
            this.status = SIMULATION_STATUS.FISH_EXTINCT;
        } else if (this.sharkCount === 0) {
            this.isTerminal = true;
            this.status = SIMULATION_STATUS.SHARKS_EXTINCT;
        } else {
            this.isTerminal = false;
            this.status = SIMULATION_STATUS.RUNNING;
        }
    }
}
