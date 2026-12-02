import { SIMULATION_CONFIG } from '../config.js';
import { Entity } from './Entity.js';
import { Fish } from './Fish.js';
import { Random } from './Random.js';
import { Shark } from './Shark.js';

/**
 * The Wa-Tor simulation engine.
 *
 * Owns the complete model state: a flat toroidal grid whose slots hold entity
 * IDs or `null`, a Map of living entity objects, the chronon counter, the
 * terminal extinction state, and the rolling population history. The engine
 * is framework-independent: it exposes no rendering concerns and can be driven
 * by any caller through `reset()`, `step()`, and the read-only statistics.
 *
 * Entities act through a narrow world facade (`this.world`) so species classes
 * never touch grid storage directly; `moveTo`, `spawn`, and `remove` are the
 * only mutators, which keeps the grid array and the entity Map consistent.
 *
 * Traces to: simulation-engine 1-7, simulation-engine 15-16
 */
export class WatorSimulation {
    /**
     * Create a simulation and populate its initial world.
     *
     * @param {Object} [config=SIMULATION_CONFIG] - Model constants.
     * @param {Random} [rng=new Random()] - The single random source.
     */
    constructor(config = SIMULATION_CONFIG, rng = new Random()) {
        this.config = config;
        this.rng = rng;
        this.width = config.gridWidth;
        this.height = config.gridHeight;
        this.cellCount = this.width * this.height;
        this.historyLength = config.historyLength;
        this.grid = new Array(this.cellCount).fill(null);
        this.entities = new Map();
        this.chronon = 0;
        this.terminalState = null;
        this.history = [];
        this.fishCount = 0;
        this.sharkCount = 0;
        this._nextId = 1;
        this._neighborTable = this._buildNeighborTable();
        this.world = this._buildWorldFacade();
        this.reset();
    }

    /**
     * Restore the world to a fresh random population and clear all run state.
     */
    reset() {
        this.grid.fill(null);
        this.entities.clear();
        this._nextId = 1;
        this.chronon = 0;
        this.terminalState = null;
        this.history = [];
        this.fishCount = 0;
        this.sharkCount = 0;

        const fishTotal = Math.round(this.cellCount * this.config.fishDensity);
        const sharkTotal = Math.round(this.cellCount * this.config.sharkDensity);
        const cells = this.rng.shuffle(this._allIndices());

        let cursor = 0;
        for (let i = 0; i < fishTotal; i += 1) {
            this.spawn('fish', cells[cursor]);
            cursor += 1;
        }
        for (let i = 0; i < sharkTotal; i += 1) {
            this.spawn('shark', cells[cursor]);
            cursor += 1;
        }
    }

    /**
     * Advance the world by exactly one chronon.
     *
     * Turn order is a shuffled snapshot of the IDs alive at the start, so
     * newborns cannot act this chronon and entities that die before their
     * turn are skipped. Does nothing once the simulation is terminal.
     */
    step() {
        if (this.terminalState !== null) {
            return;
        }

        const turnOrder = this.rng.shuffle(Array.from(this.entities.keys()));
        for (const id of turnOrder) {
            const entity = this.entities.get(id);
            if (entity === undefined) {
                continue;
            }
            entity.act(this.world);
        }

        this.chronon += 1;
        this._recordHistorySample();
        this._evaluateExtinction();
    }

    /**
     * Return the four orthogonal neighbor indices of a cell, wrapping at the
     * toroidal edges. The returned array is shared and must not be mutated.
     *
     * @param {number} index - Flat grid index.
     * @returns {number[]} North, east, south, and west neighbor indices.
     */
    neighborsOf(index) {
        return this._neighborTable[index];
    }

    /**
     * Return the orthogonal neighbors of a cell that are empty.
     *
     * @param {number} index - Flat grid index.
     * @returns {number[]} Empty neighbor indices.
     */
    emptyNeighbors(index) {
        const result = [];
        for (const neighbor of this._neighborTable[index]) {
            if (this.grid[neighbor] === null) {
                result.push(neighbor);
            }
        }
        return result;
    }

    /**
     * Return the orthogonal neighbors of a cell occupied by fish.
     *
     * @param {number} index - Flat grid index.
     * @returns {number[]} Fish-occupied neighbor indices.
     */
    fishNeighbors(index) {
        const result = [];
        for (const neighbor of this._neighborTable[index]) {
            const occupantId = this.grid[neighbor];
            if (occupantId !== null) {
                const occupant = this.entities.get(occupantId);
                if (occupant !== undefined && occupant.species === 'fish') {
                    result.push(neighbor);
                }
            }
        }
        return result;
    }

    /**
     * Return the entity occupying a cell, or null when the cell is empty.
     *
     * @param {number} index - Flat grid index.
     * @returns {Entity|null} The occupying entity, if any.
     */
    entityAt(index) {
        const occupantId = this.grid[index];
        if (occupantId === null) {
            return null;
        }
        const occupant = this.entities.get(occupantId);
        return occupant === undefined ? null : occupant;
    }

    /**
     * Move an entity onto an empty cell, updating both grid and entity.
     *
     * @param {Entity} entity - The moving entity.
     * @param {number} toIndex - Destination flat grid index (must be empty).
     */
    moveTo(entity, toIndex) {
        if (this.grid[toIndex] !== null) {
            throw new Error(`moveTo target cell ${toIndex} is occupied`);
        }
        this.grid[entity.index] = null;
        this.grid[toIndex] = entity.id;
        entity.index = toIndex;
    }

    /**
     * Create a new entity of the given species on an empty cell.
     *
     * @param {string} type - Either `fish` or `shark`.
     * @param {number} index - Flat grid index of the birth cell.
     * @returns {Entity} The newborn entity.
     */
    spawn(type, index) {
        if (this.grid[index] !== null) {
            throw new Error(`spawn target cell ${index} is occupied`);
        }
        const id = this._nextId;
        this._nextId += 1;

        let entity;
        if (type === 'fish') {
            entity = new Fish(id, index, this.config.fishBreedTime);
            this.fishCount += 1;
        } else if (type === 'shark') {
            entity = new Shark(
                id,
                index,
                this.config.sharkBreedTime,
                this.config.initialSharkEnergy
            );
            this.sharkCount += 1;
        } else {
            throw new Error(`Unknown entity type: ${type}`);
        }

        this.entities.set(id, entity);
        this.grid[index] = id;
        return entity;
    }

    /**
     * Remove an entity from the grid and the living set.
     *
     * @param {Entity} entity - The entity to remove.
     */
    remove(entity) {
        if (!this.entities.has(entity.id)) {
            return;
        }
        this.grid[entity.index] = null;
        this.entities.delete(entity.id);
        if (entity.species === 'fish') {
            this.fishCount -= 1;
        } else if (entity.species === 'shark') {
            this.sharkCount -= 1;
        }
        entity.index = -1;
    }

    /**
     * Return a snapshot of the current population statistics.
     *
     * @returns {{chronon: number, fish: number, sharks: number,
     *   terminalState: string|null}} Current stats.
     */
    stats() {
        return {
            chronon: this.chronon,
            fish: this.fishCount,
            sharks: this.sharkCount,
            terminalState: this.terminalState
        };
    }

    /**
     * Build the static toroidal neighbor table for every cell.
     *
     * @returns {number[][]} Four neighbor indices per cell.
     * @private
     */
    _buildNeighborTable() {
        const table = new Array(this.cellCount);
        for (let index = 0; index < this.cellCount; index += 1) {
            const row = Math.floor(index / this.width);
            const col = index % this.width;
            const north = ((row - 1 + this.height) % this.height) * this.width + col;
            const south = ((row + 1) % this.height) * this.width + col;
            const west = row * this.width + ((col - 1 + this.width) % this.width);
            const east = row * this.width + ((col + 1) % this.width);
            table[index] = [north, east, south, west];
        }
        return table;
    }

    /**
     * Build the narrow facade handed to entities during their action.
     *
     * @returns {Object} The world facade.
     * @private
     */
    _buildWorldFacade() {
        return {
            rng: this.rng,
            config: this.config,
            emptyNeighbors: (index) => this.emptyNeighbors(index),
            fishNeighbors: (index) => this.fishNeighbors(index),
            entityAt: (index) => this.entityAt(index),
            moveTo: (entity, toIndex) => this.moveTo(entity, toIndex),
            spawn: (type, index) => this.spawn(type, index),
            remove: (entity) => this.remove(entity)
        };
    }

    /**
     * List every flat grid index in row-major order.
     *
     * @returns {number[]} All cell indices.
     * @private
     */
    _allIndices() {
        const indices = new Array(this.cellCount);
        for (let i = 0; i < this.cellCount; i += 1) {
            indices[i] = i;
        }
        return indices;
    }

    /**
     * Append one population sample and trim the rolling window.
     *
     * @private
     */
    _recordHistorySample() {
        this.history.push({
            chronon: this.chronon,
            fish: this.fishCount,
            sharks: this.sharkCount
        });
        if (this.history.length > this.historyLength) {
            this.history.splice(0, this.history.length - this.historyLength);
        }
    }

    /**
     * Set the terminal extinction state from the current populations.
     *
     * @private
     */
    _evaluateExtinction() {
        if (this.fishCount === 0 && this.sharkCount === 0) {
            this.terminalState = 'Ecosystem collapsed';
        } else if (this.sharkCount === 0) {
            this.terminalState = 'Sharks extinct';
        } else if (this.fishCount === 0) {
            this.terminalState = 'Fish extinct';
        }
    }
}