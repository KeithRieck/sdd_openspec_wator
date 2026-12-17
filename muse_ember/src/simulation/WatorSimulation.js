import { CONFIG, EMPTY } from '../config.js';
import RandomSource from './RandomSource.js';
import Fish from './Fish.js';
import Shark from './Shark.js';

/**
 * Framework-independent Wa-Tor simulation engine (R3, AC 4).
 *
 * Owns a flat grid array of entity IDs (or `EMPTY`) plus a map of
 * entity objects extending `Entity`, keeping both consistent (R10).
 * All randomness flows through a single {@link RandomSource} (R12).
 * This module must never reference Phaser APIs or scene objects.
 */
export default class WatorSimulation {
    /**
     * Create a simulation with the given configuration.
     *
     * @param {Object} [config=CONFIG] - Model parameters (see `src/config.js`).
     */
    constructor(config = CONFIG) {
        this.config = config;
        this.rng = new RandomSource();
        this.width = config.gridWidth;
        this.height = config.gridHeight;
        this.grid = [];
        this.entities = new Map();
        this.nextId = 1;
        this.chronon = 0;
        this.fishCount = 0;
        this.sharkCount = 0;
        this.history = [];
        this.status = 'Running';
        this.terminal = false;
        this.reset();
    }

    /**
     * Create a new random world, reset chronon/history/status (R4, R15, AC 36).
     *
     * Uses exact counts derived from the configured densities, placed
     * on shuffled cell indices so no two entities share a cell (R4).
     */
    reset() {
        const total = this.width * this.height;
        this.grid = new Array(total).fill(EMPTY);
        this.entities = new Map();
        this.nextId = 1;
        this.chronon = 0;
        this.fishCount = 0;
        this.sharkCount = 0;
        this.history = [];
        this.status = 'Running';
        this.terminal = false;

        const fishTotal = Math.round(total * this.config.fishDensity);
        const sharkTotal = Math.round(total * this.config.sharkDensity);
        const indices = Array.from({ length: total }, (_, i) => i);
        this.rng.shuffle(indices);

        for (let i = 0; i < fishTotal; i++) {
            this.spawnFish(indices[i]);
        }
        for (let i = fishTotal; i < fishTotal + sharkTotal; i++) {
            this.spawnShark(indices[i]);
        }
        this.recordHistory();
    }

    /**
     * Advance the simulation by one chronon (R6-R9, AC 11-26).
     *
     * Entity IDs are snapshotted and shuffled; each surviving entity
     * acts at most once. Entities born during the chronon are absent
     * from the snapshot and therefore cannot act until the next
     * chronon (R6, AC 12). Entities eaten or dead before their turn
     * are skipped (R6, AC 13).
     */
    step() {
        if (this.terminal) {
            return;
        }
        const order = [...this.entities.keys()];
        this.rng.shuffle(order);

        for (const id of order) {
            const entity = this.entities.get(id);
            if (!entity) {
                continue;
            }
            entity.act(this);
        }

        this.chronon++;
        this.recordHistory();
        this.updateStatus();
    }

    /**
     * Return the orthogonal neighbor indices of a cell with toroidal wrapping (R5, AC 10).
     *
     * @param {number} index - Flat grid index.
     * @returns {number[]} Neighbor indices in north, east, south, west order.
     */
    neighbors(index) {
        const x = index % this.width;
        const y = Math.floor(index / this.width);
        const northX = x;
        const northY = (y - 1 + this.height) % this.height;
        const southY = (y + 1) % this.height;
        const westX = (x - 1 + this.width) % this.width;
        const eastX = (x + 1) % this.width;
        return [
            northY * this.width + northX,
            y * this.width + eastX,
            southY * this.width + x,
            y * this.width + westX
        ];
    }

    /**
     * Return adjacent indices whose cells are empty.
     *
     * @param {number} index - Flat grid index.
     * @returns {number[]} Empty neighbor indices.
     */
    emptyNeighbors(index) {
        return this.neighbors(index).filter((n) => this.grid[n] === EMPTY);
    }

    /**
     * Return adjacent indices occupied by fish.
     *
     * @param {number} index - Flat grid index.
     * @returns {number[]} Fish-occupied neighbor indices.
     */
    fishNeighbors(index) {
        return this.neighbors(index).filter((n) => {
            const occupant = this.entities.get(this.grid[n]);
            return occupant instanceof Fish;
        });
    }

    /**
     * Return the entity occupying a cell, or `null` if empty.
     *
     * @param {number} index - Flat grid index.
     * @returns {Object|null} Occupying entity or null.
     */
    entityAt(index) {
        const id = this.grid[index];
        if (id === EMPTY) {
            return null;
        }
        return this.entities.get(id) || null;
    }

    /**
     * Move an entity to a target cell, keeping grid and entity consistent (R10).
     *
     * @param {Object} entity - Entity to move.
     * @param {number} targetIndex - Destination flat grid index.
     */
    moveEntity(entity, targetIndex) {
        this.grid[entity.position] = EMPTY;
        entity.position = targetIndex;
        this.grid[targetIndex] = entity.id;
    }

    /**
     * Remove an entity from the grid and map, updating population counts (R10).
     *
     * @param {Object} entity - Entity to remove.
     */
    removeEntity(entity) {
        if (this.grid[entity.position] === entity.id) {
            this.grid[entity.position] = EMPTY;
        }
        this.entities.delete(entity.id);
        if (entity instanceof Fish) {
            this.fishCount--;
        } else if (entity instanceof Shark) {
            this.sharkCount--;
        }
    }

    /**
     * Spawn a fish at a cell and register it in grid and map (R10).
     *
     * @param {number} index - Flat grid index.
     * @returns {Fish} The new fish.
     */
    spawnFish(index) {
        const fish = new Fish(this.nextId++, index);
        this.entities.set(fish.id, fish);
        this.grid[index] = fish.id;
        this.fishCount++;
        return fish;
    }

    /**
     * Spawn a shark at a cell with initial energy (R9, AC 24).
     *
     * @param {number} index - Flat grid index.
     * @returns {Shark} The new shark.
     */
    spawnShark(index) {
        const shark = new Shark(this.nextId++, index, this.config.initialSharkEnergy);
        this.entities.set(shark.id, shark);
        this.grid[index] = shark.id;
        this.sharkCount++;
        return shark;
    }

    /**
     * Append the current population counts to the rolling history (R17, AC 45).
     */
    recordHistory() {
        this.history.push({ chronon: this.chronon, fish: this.fishCount, sharks: this.sharkCount });
        while (this.history.length > this.config.historyWindow) {
            this.history.shift();
        }
    }

    /**
     * Recompute extinction/terminal status after a chronon (R16, AC 37-43).
     */
    updateStatus() {
        if (this.fishCount === 0 && this.sharkCount === 0) {
            this.status = 'Ecosystem collapsed';
            this.terminal = true;
        } else if (this.fishCount === 0) {
            this.status = 'Fish extinct';
            this.terminal = true;
        } else if (this.sharkCount === 0) {
            this.status = 'Sharks extinct';
            this.terminal = true;
        } else {
            this.status = 'Running';
            this.terminal = false;
        }
    }
}
