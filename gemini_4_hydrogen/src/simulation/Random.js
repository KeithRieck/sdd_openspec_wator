/**
 * Single random-number generator for the entire Wa-Tor simulation.
 * All stochastic decisions (initial placement, turn-order shuffling, and neighbor
 * selection) draw exclusively from this class.
 *
 * Traces to: WSE-02
 */
export class Random {
    /**
     * Returns a floating-point pseudo-random number in [0, 1).
     *
     * @returns {number} Random float in [0, 1).
     */
    nextFloat() {
        return Math.random();
    }

    /**
     * Returns a random integer in [0, maxExclusive).
     *
     * @param {number} maxExclusive Upper exclusive bound (must be > 0).
     * @returns {number} Random integer index.
     */
    nextInt(maxExclusive) {
        return Math.floor(this.nextFloat() * maxExclusive);
    }

    /**
     * Selects and returns one element uniformly at random from a non-empty array.
     *
     * @template T
     * @param {T[]} items Array of candidate items.
     * @returns {T} Randomly chosen element.
     */
    pick(items) {
        return items[this.nextInt(items.length)];
    }

    /**
     * Performs an in-place Fisher-Yates shuffle on the provided array and returns it.
     *
     * @template T
     * @param {T[]} items Array to shuffle in place.
     * @returns {T[]} The shuffled array.
     */
    shuffle(items) {
        for (let i = items.length - 1; i > 0; i -= 1) {
            const j = this.nextInt(i + 1);
            const tmp = items[i];
            items[i] = items[j];
            items[j] = tmp;
        }
        return items;
    }
}
