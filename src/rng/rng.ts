/**
 * Draws a specified number of distinct items from the provided weighted map.
 * @param weights A map of items to their corresponding selection weights.
 * @param numberOfDraws The number of items to draw.
 * @returns An array of randomly selected items based on the provided weights.
 */
export function drawWeighted<T>(weights: ReadonlyMap<T, number>, numberOfDraws: number): T[] {
  if (numberOfDraws < 0 || weights.size < numberOfDraws) {
    throw new Error("Invalid number of draws");
  }
  if (numberOfDraws === 0) {
    return [];
  }

  let total = [...weights.values()].reduce((sum, weight) => sum + weight, 0);
  if (!Number.isFinite(total) || total <= 0) {
    throw new Error("Invalid total selection weight");
  }

  const remaining = new Map(weights);
  const results: T[] = [];

  for (let i = 0; i < numberOfDraws; i++) {
    let cursor = Math.random() * total;
    for (const [value, weight] of remaining) {
      cursor -= weight;
      if (cursor < 0) {
        results.push(value);
        remaining.delete(value);
        total -= weight;
        break;
      }
    }
  }

  if (results.length !== numberOfDraws) {
    throw new Error("Could not draw a weighted selection");
  }

  return results;
}

/**
 * Generates all possible permutations of the input array.
 * @param items The array of items to permutate.
 * @returns An array of all possible permutations of the input items.
 */
export function permutate<T>(items: readonly T[]): T[][] {
  const permutations: T[][] = [];

  backtrack(items, [], permutations);

  return permutations;
}

/**
 * Helper function for generating permutations using recursive backtracking.
 * @param items The array of items to permutate.
 * @param currentPermutation The current permutation being constructed.
 * @param results The array to store all generated permutations.
 */
function backtrack<T>(items: readonly T[], currentPermutation: T[], results: T[][]): void {
  if (currentPermutation.length === items.length) {
    results.push([...currentPermutation]);
    return;
  }

  for (const item of items) {
    if (currentPermutation.includes(item)) continue;

    currentPermutation.push(item);
    backtrack(items, currentPermutation, results);
    currentPermutation.pop();
  }
}

/**
 * Shuffles the elements of the provided array in place using the Fisher-Yates algorithm.
 * @param array The array to shuffle.
 */
export function shuffle(array: unknown[]): void {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}
