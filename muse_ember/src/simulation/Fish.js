import Entity from './Entity.js';

/**
 * A Wa-Tor fish (R7, AC 14-17).
 *
 * On its turn a fish moves to a randomly selected adjacent empty cell.
 * A breeding-ready fish that moves leaves a newborn fish in its old
 * cell and resets its breed timer; a blocked breeding-ready fish
 * resets its timer; a blocked young fish keeps aging.
 */
export default class Fish extends Entity {
    /**
     * Perform this fish's action for one chronon (R7).
     *
     * @param {Object} world - The owning `WatorSimulation`.
     */
    act(world) {
        const breedTime = world.config.fishBreedTime;
        const ready = this.isBreedingReady(breedTime);
        const emptyNeighbors = world.emptyNeighbors(this.position);

        if (emptyNeighbors.length === 0) {
            // R7: blocked fish — reset timer if breeding-ready, else keep aging.
            if (ready) {
                this.breedAge = 0;
            } else {
                this.breedAge++;
            }
            return;
        }

        const target = world.rng.pick(emptyNeighbors);
        const oldPosition = this.position;
        world.moveEntity(this, target);

        if (ready) {
            // R7: successful breeding move leaves a newborn in the old cell.
            world.spawnFish(oldPosition);
            this.breedAge = 0;
        } else {
            this.breedAge++;
        }
    }
}
