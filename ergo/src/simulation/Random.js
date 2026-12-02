/**
 * The simulation's single random-number source.
 *
 * Every random decision in the app - initial placement, movement selection,
 * and turn-order shuffling - is drawn from one shared instance of this class.
 * This module is the only place in the codebase that calls `Math.random()`.
 *
 * Traces to: simulation-engine 5
 */
export class Random {
    /**
     * Create a random source backed by `Math.random()`.
     */
    constructor() {
        // Intentionally empty: Math.random() is the entropy source.
    }

    /**
     * Return a floating-point value in [0, 1).
     *
     * @returns {number} A pseudo-random float.
     */
    next() {
        return Math.random();
    }

    /**
     * Return an integer in [0, n).
     *
     * @param {number} n - Exclusive upper bound.
     * @returns {number} A pseudo-random integer.
     */
    int(n) {
        return Math.floor(this.next() * n);
    }

    /**
     * Pick one element from a non-empty array.
     *
     * @param {Array} list - Candidate elements.
     * @returns {*} The chosen element.
     */
    pick(list) {
        return list[this.int(list.length)];
    }

    /**
     * Return a shuffled copy of the given array (Fisher-Yates).
     *
     * @param {Array} list - Elements to shuffle.
     * @returns {Array} A new array with the same elements in random order.
     */
    shuffle(list) {
        const result = list.slice();
        for (let i = result.length - 1; i > 0; i -= 1) {
            const j = this.int(i + 1);
            const tmp = result[i];
            result[i] = result[j];
            result[j] = tmp;
        }
        return result;
    }
}