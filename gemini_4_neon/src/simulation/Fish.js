import Entity from './Entity.js';

/**
 * Fish entity in the Wa-Tor simulation (PRD AC #14-#17, #58, #60).
 *
 * Fish move orthogonally to random adjacent empty cells and reproduce
 * by leaving a newborn fish in their vacated cell when breeding-ready.
 */
export default class Fish extends Entity {
    /**
     * Create a new Fish entity.
     *
     * @param {number} id - Unique positive entity identifier.
     * @param {number} position - Flat grid array index of the fish's cell.
     * @param {number} breedTime - Chronons required before the fish can breed.
     */
    constructor(id, position, breedTime) {
        super(id, position, breedTime, 'fish');
    }

    /**
     * Execute one chronon turn for this fish (PRD AC #14, #15, #16, #17).
     *
     * - Ages the breed timer by 1.
     * - If at least one adjacent empty cell exists, moves to a random one;
     *   if breeding-ready, leaves a new fish in the old cell and resets breedAge to 0.
     * - If no adjacent empty cell exists and breeding-ready, resets breedAge to 0.
     * - If no adjacent empty cell exists and not breeding-ready, keeps the aged breedAge.
     *
     * @param {import('./WatorSimulation.js').default} simulation - Active simulation instance.
     */
    act(simulation) {
        this.incrementBreedAge();
        const readyToBreed = this.isBreedingReady();
        const emptyNeighbors = simulation.getEmptyNeighbors(this.position);

        if (emptyNeighbors.length > 0) {
            const oldPos = this.position;
            const targetPos = simulation.rng.pick(emptyNeighbors);
            simulation.moveEntity(this, targetPos);

            if (readyToBreed) {
                simulation.spawnFish(oldPos);
                this.resetBreedAge();
            }
        } else if (readyToBreed) {
            this.resetBreedAge();
        }
    }
}
