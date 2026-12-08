import Entity from './Entity.js';

/**
 * Shark entity in the Wa-Tor simulation (PRD AC #18-#26, #58, #60).
 *
 * Sharks lose energy each chronon, starve at zero energy, hunt adjacent fish
 * to gain energy, otherwise move to adjacent empty cells, and reproduce when
 * breeding-ready upon a successful move.
 */
export default class Shark extends Entity {
    /**
     * Create a new Shark entity.
     *
     * @param {number} id - Unique positive entity identifier.
     * @param {number} position - Flat grid array index of the shark's cell.
     * @param {number} breedTime - Chronons required before the shark can breed.
     * @param {number} energy - Initial energy level (PRD AC #24).
     */
    constructor(id, position, breedTime, energy) {
        super(id, position, breedTime, 'shark');
        this.energy = energy;
    }

    /**
     * Execute one chronon turn for this shark (PRD AC #18-#26).
     *
     * - Decrements energy by `sharkEnergyCostPerChronon` before movement/eating (AC #18).
     * - If energy reaches 0 or below, removes shark immediately without acting (AC #19).
     * - Ages the breed timer by 1.
     * - Prefers moving to a random adjacent fish cell, eating it and gaining energy (AC #20, #21).
     * - Otherwise moves to a random adjacent empty cell (AC #22).
     * - If moved and breeding-ready, leaves a newborn shark in the old cell with
     *   `initialSharkEnergy` and resets parent breedAge to 0 (AC #23, #24).
     * - If blocked and breeding-ready, resets breedAge to 0; otherwise keeps aged breedAge (AC #25, #26).
     *
     * @param {import('./WatorSimulation.js').default} simulation - Active simulation instance.
     */
    act(simulation) {
        this.energy -= simulation.sharkEnergyCostPerChronon;
        if (this.energy <= 0) {
            simulation.removeEntity(this);
            return;
        }

        this.incrementBreedAge();
        const readyToBreed = this.isBreedingReady();
        const oldPos = this.position;

        const fishNeighbors = simulation.getFishNeighbors(oldPos);
        let moved = false;

        if (fishNeighbors.length > 0) {
            const targetPos = simulation.rng.pick(fishNeighbors);
            const prey = simulation.getEntityAt(targetPos);
            if (prey) {
                simulation.removeEntity(prey);
            }
            simulation.moveEntity(this, targetPos);
            this.energy += simulation.sharkEnergyGain;
            moved = true;
        } else {
            const emptyNeighbors = simulation.getEmptyNeighbors(oldPos);
            if (emptyNeighbors.length > 0) {
                const targetPos = simulation.rng.pick(emptyNeighbors);
                simulation.moveEntity(this, targetPos);
                moved = true;
            }
        }

        if (moved) {
            if (readyToBreed) {
                simulation.spawnShark(oldPos);
                this.resetBreedAge();
            }
        } else if (readyToBreed) {
            this.resetBreedAge();
        }
    }
}
