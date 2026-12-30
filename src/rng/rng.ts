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
  return [...permutations(items)];
}

export function* permutations<T>(items: readonly T[]): Generator<T[]> {
  function* backtrack<T>(items: readonly T[], currentPermutation: T[]): Generator<T[]> {
    if (currentPermutation.length === items.length) {
      yield [...currentPermutation];
      return;
    }

    for (const item of items) {
      if (currentPermutation.includes(item)) {
        continue;
      }

      currentPermutation.push(item);
      yield* backtrack(items, currentPermutation);
      currentPermutation.pop();
    }
  }

  yield* backtrack(items, []);
}

/**
 * Generates all possible combinations of the specified count from the input items.
 * @param items The array of items to choose from.
 * @param count The number of items to select in each combination.
 * @returns A generator yielding all possible combinations of the specified count from the input items.
 */
export function* combinations<T>(items: readonly T[], count: number): Generator<T[]> {
  if (!Number.isInteger(count) || count < 0 || count > items.length) {
    throw new Error("Invalid count");
  }
  
  if (count === 0) {
    yield [];
    return;
  }

  function* backtrack<T>(startIndex: number, items: readonly T[], currentPermutation: T[]): Generator<T[]> {
    if (currentPermutation.length === count) {
      yield [...currentPermutation];
      return;
    }

    const remaining = count - currentPermutation.length;
    for (let i = startIndex; i <= items.length - remaining; i++) {
      currentPermutation.push(items[i]);
      yield* backtrack(i + 1, items, currentPermutation);
      currentPermutation.pop();
    }
  }

  yield* backtrack(0, items, []);
}
