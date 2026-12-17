/**
 * Common base class for all Wa-Tor entities (R10, AC 58, 59).
 *
 * Each entity carries an ID, the flat grid index of its cell, and a
 * breed age. Subclasses (`Fish`, `Shark`) decide their own chronon
 * action via {@link Entity#act} (R11, AC 60).
 */
export default class Entity {
    /**
     * Create an entity.
     *
     * @param {number} id - Unique entity ID.
     * @param {number} position - Flat grid index of the entity's cell (R10, AC 27b).
     */
    constructor(id, position) {
        this.id = id;
        this.position = position;
        this.breedAge = 0;
    }

    /**
     * Whether this entity has survived long enough to breed (R10, AC 59).
     *
     * @param {number} breedTime - Chronons required before breeding is allowed.
     * @returns {boolean} True if `breedAge` has reached `breedTime`.
     */
    isBreedingReady(breedTime) {
        return this.breedAge >= breedTime;
    }

    /**
     * Perform this entity's action for one chronon.
     *
     * Subclasses override this method (R11, AC 60). The base
     * implementation ages the entity by one chronon.
     *
     * @param {Object} world - The owning `WatorSimulation`.
     */
    act(world) {
        this.breedAge++;
    }
}
