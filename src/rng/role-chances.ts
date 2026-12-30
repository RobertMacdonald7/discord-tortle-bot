import { permutations } from "./rng";
import type { Role, UserWeights } from "../shared/types";

type RoleCategory = "heal" | "dps";
interface SelectionGroup {
  playerIndices: number[];
  probability: number;
}

/**
 * Yields each distinct group of selected players and its probability.
 * Players are drawn without replacement using their overall weights.
 * @param weights The array of user weights.
 * @param numberOfRoles The number of roles to assign.
 * @returns Selection groups with player indices and their selection probabilities.
 */
function* selectionGroups(
  weights: readonly UserWeights[],
  numberOfRoles: number,
  playerIndices: number[] = [],
  startIndex = 0,
): Generator<SelectionGroup> {
  if (playerIndices.length === numberOfRoles) {
    // Players outside this group remain eligible throughout every draw of this group.
    const outsideGroupWeight = weights.reduce(
      (sum, player, index) => sum + (playerIndices.includes(index) ? 0 : player.overall),
      0,
    );
    let probability = 0;
    // A group can be drawn in multiple orders, so sum the probability of each order.
    for (const order of permutations(playerIndices)) {
      let orderProbability = 1;
      for (const [draw, playerIndex] of order.entries()) {
        // Previously drawn players are excluded from the denominator.
        const remainingWeight = order
          .slice(draw)
          .reduce((sum, index) => sum + weights[index].overall, outsideGroupWeight);
        orderProbability *= weights[playerIndex].overall / remainingWeight;
      }
      probability += orderProbability;
    }
    yield { playerIndices: [...playerIndices], probability };
    return;
  }

  // Increasing indices enumerate each group once, regardless of its possible draw orders.
  for (let index = startIndex; index <= weights.length - (numberOfRoles - playerIndices.length); index++) {
    playerIndices.push(index);
    yield* selectionGroups(weights, numberOfRoles, playerIndices, index + 1);
    playerIndices.pop();
  }
}

/**
 * Yields each arrangement of selected players across roles and its relative weight.
 * @param playerIndices The indices of the players to arrange.
 * @param weights The array of user weights.
 * @param roles The array of role categories to assign.
 * @returns Role arrangements with the assigned players and their corresponding weights.
 */
function* roleArrangements(playerIndices: number[], weights: readonly UserWeights[], roles: readonly RoleCategory[]) {
  for (const players of permutations(playerIndices)) {
    yield {
      players,
      // The assignment draw weights an arrangement by the product of its players' role weights.
      weight: roles.reduce((product, role, index) => product * weights[players[index]][role], 1),
    };
  }
}

/**
 * Calculates each eligible user's pre-run chance of receiving each role category.
 * First, players are drawn using overall weights; then they are assigned roles using category weights.
 * Pass only open roles and eligible users; preassigned users are not part of the random draw.
 * Category chances are individual probabilities, so their sum equals the number of open roles in that category.
 */
export function roleSelectionChances<T>(
  userWeights: ReadonlyMap<T, UserWeights>,
  openRoles: readonly Role[],
): Map<T, Record<RoleCategory, number>> {
  if (new Set(openRoles).size !== openRoles.length || openRoles.length > userWeights.size) {
    throw new Error("Invalid open roles");
  }
  const entries = [...userWeights];
  if (
    entries.some(([, weights]) =>
      [weights.overall, weights.heal, weights.dps].some((weight) => !Number.isFinite(weight) || weight <= 0),
    )
  ) {
    throw new Error("Invalid user weights");
  }
  const total = entries.reduce((sum, [, weights]) => sum + weights.overall, 0);
  if (!Number.isFinite(total)) {
    throw new Error("Invalid total selection weight");
  }

  const chances = new Map<T, Record<RoleCategory, number>>(entries.map(([user]) => [user, { heal: 0, dps: 0 }]));
  const weights = entries.map(([, userWeight]) => userWeight);
  const roleCategories: RoleCategory[] = openRoles.map((role) => (role.startsWith("heal") ? "heal" : "dps"));

  for (const group of selectionGroups(weights, roleCategories.length)) {
    const arrangementWeightsByPlayer = new Map(group.playerIndices.map((index) => [index, { heal: 0, dps: 0 }]));
    let totalArrangementWeight = 0;

    // Accumulate the weights of arrangements assigning each player to each category.
    for (const arrangement of roleArrangements(group.playerIndices, weights, roleCategories)) {
      totalArrangementWeight += arrangement.weight;
      for (const [index, role] of roleCategories.entries()) {
        const categoryWeights = arrangementWeightsByPlayer.get(arrangement.players[index]);
        if (!categoryWeights) {
          throw new Error("Missing user role weights");
        }
        categoryWeights[role] += arrangement.weight;
      }
    }
    if (!Number.isFinite(totalArrangementWeight) || totalArrangementWeight <= 0) {
      throw new Error("Invalid total role assignment weight");
    }

    // Divide by the total arrangement weight to get P(category | group).
    // P(group and category) = P(group) * P(category | group); add it across groups.
    for (const [index, categoryWeights] of arrangementWeightsByPlayer) {
      const chance = chances.get(entries[index][0]);
      if (!chance) {
        throw new Error("Missing user role chances");
      }
      chance.heal += group.probability * (categoryWeights.heal / totalArrangementWeight);
      chance.dps += group.probability * (categoryWeights.dps / totalArrangementWeight);
    }
  }
  return chances;
}
