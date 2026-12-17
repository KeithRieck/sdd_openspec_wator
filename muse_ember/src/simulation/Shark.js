import Entity from './Entity.js';

/**
 * A Wa-Tor shark (R8, R9, AC 18-26).
 *
 * On its turn a shark first pays its per-chronon energy cost and dies
 * immediately at zero energy. Otherwise it eats a randomly selected
 * adjacent fish if one exists, else moves to a random adjacent empty
 * cell. Breeding follows the same rules as fish; eating counts as a
 * successful move for breeding.
 */
export default class Shark extends Entity {
    /**
     * Create a shark.
     *
     * @param {number} id - Unique entity ID.
     * @param {number} position - Flat grid index of the shark's cell.
     * @param {number} energy - Initial energy (R9, AC 24).
     */
    constructor(id, position, energy) {
        super(id, position);
        this.energy = energy;
    }

    /**
     * Perform this shark's action for one chronon (R8, R9).
     *
     * @param {Object} world - The owning `WatorSimulation`.
     */
    act(world) {
        const config = world.config;

        // R8: energy is decremented before movement or eating.
        this.energy -= config.sharkEnergyCostPerChronon;
        if (this.energy <= 0) {
            // R8: starving shark is removed immediately, without moving or eating.
            world.removeEntity(this);
            return;
        }

        const ready = this.isBreedingReady(config.sharkBreedTime);
        const fishNeighbors = world.fishNeighbors(this.position);
        let moved = false;
        let oldPosition = this.position;

        if (fishNeighbors.length > 0) {
            // R8: eat a randomly selected adjacent fish and gain energy.
            const target = world.rng.pick(fishNeighbors);
            const prey = world.entityAt(target);
            world.removeEntity(prey);
            world.moveEntity(this, target);
            this.energy += config.sharkEnergyGain;
            moved = true;
        } else {
            const emptyNeighbors = world.emptyNeighbors(this.position);
            if (emptyNeighbors.length > 0) {
                const target = world.rng.pick(emptyNeighbors);
                world.moveEntity(this, target);
                moved = true;
            }
        }

        if (moved) {
            if (ready) {
                // R9: breeding move (including eating) leaves a newborn shark.
                world.spawnShark(oldPosition);
                this.breedAge = 0;
            } else {
                this.breedAge++;
            }
        } else if (ready) {
            // R9: blocked breeding-ready shark resets its timer.
            this.breedAge = 0;
        } else {
            // R9: blocked young shark keeps aging.
            this.breedAge++;
        }
    }
}
