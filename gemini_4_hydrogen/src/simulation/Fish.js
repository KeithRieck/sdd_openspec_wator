import { Entity } from './Entity.js';

/**
 * Prey entity in the Wa-Tor simulation.
 * Moves orthogonally to a random empty cell and reproduces by leaving a new fish
 * in its vacated cell once its breed age reaches `fishBreedTime`.
 *
 * Traces to: WSE-01, WSE-04
 */
export class Fish extends Entity {
    /**
     * Executes one chronon of fish movement and breeding behavior.
     *
     * @param {import('./WatorSimulation.js').WatorSimulation} simulation Active simulation instance.
     * @returns {void}
     */
    act(simulation) {
        const breedReady = this.isBreedingReady(simulation.fishBreedTime);
        const emptyNeighbors = simulation.getEmptyNeighbors(this.position);

        if (emptyNeighbors.length > 0) {
            const oldPosition = this.position;
            const targetIndex = simulation.random.pick(emptyNeighbors);
            simulation.moveEntity(this, targetIndex);

            if (breedReady) {
                simulation.spawnFish(oldPosition);
                this.resetBreedAge();
            } else {
                this.incrementBreedAge();
            }
            return;
        }

        if (breedReady) {
            this.resetBreedAge();
        } else {
            this.incrementBreedAge();
        }
    }
}
