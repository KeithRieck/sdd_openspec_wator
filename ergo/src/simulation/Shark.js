import { Entity } from './Entity.js';

/**
 * A shark: the predator species of the Wa-Tor world.
 *
 * On its turn a shark first pays the per-chronon energy cost and dies
 * immediately at zero energy. A surviving shark moves to a random adjacent
 * fish and devours it when prey is available, gaining energy; otherwise it
 * moves to a random adjacent empty cell. Eating counts as a successful move
 * for reproduction. Breeding follows the same matrix as fish: a ready shark
 * that moved leaves a newborn (with fresh initial energy) in its old cell and
 * resets its breed timer; a ready shark that could not move resets without
 * reproducing; a shark that is not ready keeps aging.
 *
 * Traces to: simulation-engine 10, simulation-engine 11,
 * simulation-engine 12, simulation-engine 13, simulation-engine 14
 */
export class Shark extends Entity {
    /**
     * Create a shark.
     *
     * @param {number} id - Unique identifier within the simulation.
     * @param {number} index - Flat grid array index of the occupied cell.
     * @param {number} breedTime - Chronons required between reproductions.
     * @param {number} energy - Starting energy.
     */
    constructor(id, index, breedTime, energy) {
        super(id, index, breedTime);
        this.species = 'shark';
        this.energy = energy;
    }

    /**
     * Perform the shark action for one chronon.
     *
     * @param {Object} world - The simulation world facade.
     */
    act(world) {
        this.energy -= world.config.sharkEnergyCostPerChronon;
        if (this.energy <= 0) {
            world.remove(this);
            return;
        }

        this.breedAge += 1;

        const previousIndex = this.index;
        const fishCells = world.fishNeighbors(this.index);
        let moved = false;

        if (fishCells.length > 0) {
            const target = world.rng.pick(fishCells);
            const prey = world.entityAt(target);
            if (prey !== null) {
                world.remove(prey);
            }
            world.moveTo(this, target);
            this.energy += world.config.sharkEnergyGain;
            moved = true;
        } else {
            const empty = world.emptyNeighbors(this.index);
            if (empty.length > 0) {
                world.moveTo(this, world.rng.pick(empty));
                moved = true;
            }
        }

        if (this.isBreedingReady()) {
            if (moved) {
                world.spawn('shark', previousIndex);
            }
            this.breedAge = 0;
        }
    }
}