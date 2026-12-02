import { Entity } from './Entity.js';

/**
 * A fish: the prey species of the Wa-Tor world.
 *
 * On its turn a fish ages one chronon, then moves to a random adjacent empty
 * cell if any exists. A breeding-ready fish that moves leaves a newborn fish
 * in the cell it vacated and resets its own breed timer. A breeding-ready
 * fish with no empty neighbor resets its breed timer without reproducing;
 * a fish that is not yet breeding-ready simply keeps aging.
 *
 * Traces to: simulation-engine 8, simulation-engine 9
 */
export class Fish extends Entity {
    /**
     * Create a fish.
     *
     * @param {number} id - Unique identifier within the simulation.
     * @param {number} index - Flat grid array index of the occupied cell.
     * @param {number} breedTime - Chronons required between reproductions.
     */
    constructor(id, index, breedTime) {
        super(id, index, breedTime);
        this.species = 'fish';
    }

    /**
     * Perform the fish action for one chronon.
     *
     * @param {Object} world - The simulation world facade.
     */
    act(world) {
        this.breedAge += 1;

        const empty = world.emptyNeighbors(this.index);
        let moved = false;
        if (empty.length > 0) {
            const previousIndex = this.index;
            world.moveTo(this, world.rng.pick(empty));
            moved = true;

            if (this.isBreedingReady()) {
                world.spawn('fish', previousIndex);
                this.breedAge = 0;
            }
        }

        if (!moved && this.isBreedingReady()) {
            this.breedAge = 0;
        }
    }
}