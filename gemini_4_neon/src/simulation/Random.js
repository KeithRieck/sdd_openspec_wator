/**
 * Single random-number generator for the entire Wa-Tor simulation.
 *
 * Every random choice — world initialization, movement selection, and
 * turn-order shuffling — draws exclusively from this class so `Math.random()`
 * is never called anywhere else in the simulation (PRD AC #61).
 */
export default class Random {
    /**
     * Return a floating-point number in the half-open interval [0, 1).
     *
     * @returns {number} Random float in [0, 1).
     */
    next() {
        return Math.random();
    }

    /**
     * Return a random integer in [0, max - 1].
     *
     * @param {number} max - Exclusive upper bound (must be > 0).
     * @returns {number} Random integer from 0 to max - 1.
     */
    nextInt(max) {
        return Math.floor(this.next() * max);
    }

    /**
     * Pick a uniformly random element from a non-empty array.
     *
     * @template T
     * @param {T[]} items - Non-empty array of candidates.
     * @returns {T} Randomly selected element.
     */
    pick(items) {
        return items[this.nextInt(items.length)];
    }

    /**
     * Shuffle an array in place using the Fisher-Yates algorithm (PRD AC #11, #61).
     *
     * @template T
     * @param {T[]} items - Array to shuffle in place.
     * @returns {T[]} The same array, shuffled.
     */
    shuffle(items) {
        for (let i = items.length - 1; i > 0; i--) {
            const j = this.nextInt(i + 1);
            const tmp = items[i];
            items[i] = items[j];
            items[j] = tmp;
        }
        return items;
    }
}
