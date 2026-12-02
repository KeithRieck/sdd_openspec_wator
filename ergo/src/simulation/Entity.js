/**
 * Abstract base class for every living thing in the Wa-Tor world.
 *
 * An entity is a plain model object: it knows its unique ID, its flat-grid
 * position (`index`), and its breeding state (`breedAge` against
 * `breedTime`). Concrete subclasses decide their own per-chronon behavior by
 * implementing `act(world)`.
 *
 * Traces to: simulation-engine 7
 */
export class Entity {
    /**
     * Create an entity.
     *
     * @param {number} id - Unique identifier within the simulation.
     * @param {number} index - Flat grid array index of the occupied cell.
     * @param {number} breedTime - Chronons required between reproductions.
     */
    constructor(id, index, breedTime) {
        this.id = id;
        this.index = index;
        this.breedTime = breedTime;
        this.breedAge = 0;
        this.species = 'entity';
    }

    /**
     * Whether this entity has survived long enough to reproduce.
     *
     * @returns {boolean} True when breed age has reached the breed time.
     */
    isBreedingReady() {
        return this.breedAge >= this.breedTime;
    }

    /**
     * Perform this entity's action for one chronon.
     *
     * Subclasses override this method to implement species behavior. The
     * `world` argument is a narrow facade exposing neighbor queries, random
     * choice, and the movement/spawn/remove mutators.
     *
     * @param {Object} world - The simulation world facade.
     * @throws {Error} Always, when the base implementation is called.
     */
    act(world) {
        throw new Error('Entity.act(world) must be implemented by a subclass');
    }
}