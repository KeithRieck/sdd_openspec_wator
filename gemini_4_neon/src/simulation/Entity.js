/**
 * Abstract base class for all Wa-Tor simulation entities (PRD AC #27, #58, #59).
 *
 * Stores shared identity, flat grid position, and breeding timer state, and
 * defines the `act(simulation)` contract implemented by subclasses (PRD AC #60).
 */
export default class Entity {
    /**
     * Create a new simulation entity.
     *
     * @param {number} id - Unique positive entity identifier.
     * @param {number} position - Flat grid array index of the entity's cell (PRD AC #27b).
     * @param {number} breedTime - Chronons required before the entity is breeding-ready.
     * @param {string} type - Entity type discriminator ('fish' or 'shark').
     */
    constructor(id, position, breedTime, type) {
        this.id = id;
        this.position = position;
        this.breedAge = 0;
        this.breedTime = breedTime;
        this.type = type;
    }

    /**
     * Advance the entity's breed age by one chronon.
     */
    incrementBreedAge() {
        this.breedAge += 1;
    }

    /**
     * Check whether the entity has reached or exceeded its breeding threshold (PRD AC #59).
     *
     * @returns {boolean} True if ready to breed.
     */
    isBreedingReady() {
        return this.breedAge >= this.breedTime;
    }

    /**
     * Reset the entity's breed age back to zero (PRD AC #15, #16, #23, #25).
     */
    resetBreedAge() {
        this.breedAge = 0;
    }

    /**
     * Execute this entity's turn during a chronon (PRD AC #60).
     * Subclasses must override this method.
     *
     * @param {import('./WatorSimulation.js').default} _simulation - Active simulation instance.
     */
    act(_simulation) {
        throw new Error('Subclasses of Entity must implement act(simulation).');
    }
}
