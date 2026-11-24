/**
 * Abstract base class for all Wa-Tor inhabitants stored in the simulation.
 * Exposes shared entity identity, flat grid index position, breed age, birth chronon,
 * and polymorphic chronon action contract.
 *
 * Traces to: WSE-01, WSE-03, WSE-04, WSE-05
 */
export class Entity {
    /**
     * @param {number} id Unique entity identifier.
     * @param {number} position Flat grid index occupied by this entity.
     * @param {number} bornChronon Chronon index in which this entity was created.
     * @param {number} [breedAge=0] Initial breed timer value.
     */
    constructor(id, position, bornChronon, breedAge = 0) {
        if (new.target === Entity) {
            throw new TypeError('Entity is an abstract class and cannot be instantiated directly.');
        }
        this.id = id;
        this.position = position;
        this.bornChronon = bornChronon;
        this.breedAge = breedAge;
    }

    /**
     * Returns whether this entity has reached or exceeded the required breed time.
     *
     * @param {number} breedTime Minimum breed age required to reproduce.
     * @returns {boolean} True when ready to breed.
     */
    isBreedingReady(breedTime) {
        return this.breedAge >= breedTime;
    }

    resetBreedAge() {
        this.breedAge = 0;
    }

    incrementBreedAge() {
        this.breedAge += 1;
    }

    /**
     * Executes this entity's behavior for the current chronon.
     *
     * @param {import('./WatorSimulation.js').WatorSimulation} simulation Simulation instance.
     * @returns {void}
     */
    act(simulation) {
        throw new Error(`act(simulation) must be implemented by ${this.constructor.name}`);
    }
}
