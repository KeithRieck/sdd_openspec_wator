/**
 * The single random-number source for the whole simulation (R12, AC 61).
 *
 * Every random choice — initialization, turn-order shuffling, and
 * movement selection — draws from this class. `Math.random()` is called
 * in exactly one place: {@link RandomSource#next}.
 */
export default class RandomSource {
    /**
     * Return the next random number in [0, 1).
     *
     * @returns {number} Random value in [0, 1).
     */
    next() {
        return Math.random();
    }

    /**
     * Pick a uniformly random element from a non-empty array.
     *
     * @param {Array} array - Non-empty array to pick from.
     * @returns {*} The randomly selected element.
     */
    pick(array) {
        const index = Math.floor(this.next() * array.length);
        return array[index];
    }

    /**
     * Shuffle an array in place using the Fisher-Yates algorithm.
     *
     * @param {Array} array - Array to shuffle in place.
     * @returns {Array} The shuffled array (same reference).
     */
    shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(this.next() * (i + 1));
            const tmp = array[i];
            array[i] = array[j];
            array[j] = tmp;
        }
        return array;
    }
}
