import { Entity } from './Entity.js';

/**
 * Predator entity in the Wa-Tor simulation.
 * Consumes energy each chronon, starves at zero energy, hunts adjacent fish before
 * falling back to empty cells, and reproduces into its vacated cell when ready.
 *
 * Traces to: WSE-01, WSE-05
 */
export class Shark extends Entity {
    /**
     * @param {number} id Unique entity identifier.
     * @param {number} position Flat grid index occupied by this shark.
     * @param {number} bornChronon Chronon index in which this shark was created.
     * @param {number} energy Initial energy level.
     * @param {number} [breedAge=0] Initial breed timer value.
     */
    constructor(id, position, bornChronon, energy, breedAge = 0) {
        super(id, position, bornChronon, breedAge);
        this.energy = energy;
    }

    /**
     * Executes one chronon of shark energy decay, hunting/movement, and breeding.
     *
     * @param {import('./WatorSimulation.js').WatorSimulation} simulation Active simulation instance.
     * @returns {void}
     */
    act(simulation) {
        this.energy -= simulation.sharkEnergyCostPerChronon;
        if (this.energy <= 0) {
            simulation.removeEntity(this);
            return;
        }

        const breedReady = this.isBreedingReady(simulation.sharkBreedTime);
        const fishNeighbors = simulation.getFishNeighbors(this.position);

        if (fishNeighbors.length > 0) {
            const oldPosition = this.position;
            const targetIndex = simulation.random.pick(fishNeighbors);
            const prey = simulation.getEntityAt(targetIndex);
            if (prey) {
                simulation.removeEntity(prey);
            }
            simulation.moveEntity(this, targetIndex);
            this.energy += simulation.sharkEnergyGain;

            if (breedReady) {
                simulation.spawnShark(oldPosition);
                this.resetBreedAge();
            } else {
                this.incrementBreedAge();
            }
            return;
        }

        const emptyNeighbors = simulation.getEmptyNeighbors(this.position);
        if (emptyNeighbors.length > 0) {
            const oldPosition = this.position;
            const targetIndex = simulation.random.pick(emptyNeighbors);
            simulation.moveEntity(this, targetIndex);

            if (breedReady) {
                simulation.spawnShark(oldPosition);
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
