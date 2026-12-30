import { combinations, permutations } from "./rng";
import type { Role, UserWeights } from "../shared/types";

type RoleCategory = "heal" | "dps";

interface SelectionGroup {
  probability: number;
  roleWeightsByPlayer: Map<number, { heal: number; dps: number }>;
  totalRoleAssignmentWeight: number;
}

function isPositiveFinite(number: number): boolean {
  return Number.isFinite(number) && number > 0;
}

function hasValidUserWeights(weights: UserWeights): boolean {
  return isPositiveFinite(weights.overall) && isPositiveFinite(weights.heal) && isPositiveFinite(weights.dps);
}

/**
 * Calculates the probability of a specific draw order occurring.
 * @param order The order in which players are drawn.
 * @param weights The array of user weights.
 * @param outsideGroupWeight The total weight of players not in the current group.
 * @returns The probability of the given draw order occurring.
 */
function drawOrderProbability(
  order: readonly number[],
  weights: readonly UserWeights[],
  outsideGroupWeight: number,
): number {
  let probability = 1;
  for (const [draw, playerIndex] of order.entries()) {
    const remainingWeight = order.slice(draw).reduce((sum, index) => sum + weights[index].overall, outsideGroupWeight);
    probability *= weights[playerIndex].overall / remainingWeight;
  }
  return probability;
}

/**
 * Accumulates the weight of a specific role assignment for a given draw order.
 * Updates the role weights for each player in the provided map.
 * @param order The order in which players are drawn.
 * @param weights The array of user weights.
 * @param roles The categories of the roles to assign.
 * @param roleWeightsByPlayer A map of player indices to their accumulated role weights.
 * @returns The weight of the current role assignment.
 */
function accumulateRoleAssignmentWeight(
  order: readonly number[],
  weights: readonly UserWeights[],
  roles: readonly RoleCategory[],
  roleWeightsByPlayer: Map<number, { heal: number; dps: number }>,
): number {
  const assignmentWeight = roles.reduce((product, role, index) => product * weights[order[index]][role], 1);

  for (const [roleIndex, role] of roles.entries()) {
    const playerIndex = order[roleIndex];
    const playerRoleWeights = roleWeightsByPlayer.get(playerIndex);
    if (!playerRoleWeights) {
      throw new Error(`Missing role weights for player ${playerIndex}`);
    }
    playerRoleWeights[role] += assignmentWeight;
  }

  return assignmentWeight;
}

/**
 * Yields each distinct group of selected players and its probability.
 * Players are drawn without replacement using their overall weights.
 * @param weights The array of user weights.
 * @param roles The categories of the roles to assign.
 * @returns Selection groups with their probabilities, role weights by player, and total role assignment weight.
 */
function* groupCombinationProbabilities(
  weights: readonly UserWeights[],
  roles: readonly RoleCategory[],
): Generator<SelectionGroup> {
  // Iterate over all combinations of players for the given number of roles.
  for (const combination of combinations(
    weights.map((_, index) => index),
    roles.length,
  )) {
    // Calculate the total weight of players not in the current combination.
    const outsideGroupWeight = weights.reduce(
      (sum, weight, index) => sum + (combination.includes(index) ? 0 : weight.overall),
      0,
    );

    const roleWeightsByPlayer = new Map(combination.map((index) => [index, { heal: 0, dps: 0 }]));

    let probability = 0;
    let totalRoleAssignmentWeight = 0;

    // Iterate over all permutations of the current combination to account for different draw orders.
    for (const order of permutations(combination)) {
      probability += drawOrderProbability(order, weights, outsideGroupWeight);
      totalRoleAssignmentWeight += accumulateRoleAssignmentWeight(order, weights, roles, roleWeightsByPlayer);
    }

    yield { probability, roleWeightsByPlayer, totalRoleAssignmentWeight };
  }
}

/**
 * Calculates each eligible user's pre-run chance of receiving each role category.
 * First, players are drawn using overall weights; then they are assigned roles using category weights.
 * Pass only open roles and eligible users; preassigned users are not part of the random draw.
 * Category chances are individual probabilities, so their sum equals the number of open roles in that category.
 * @param userWeights A map of users to their weights.
 * @param openRoles The list of open roles to assign.
 * @returns A map of users to their calculated role selection chances.
 */
export function roleSelectionChances<T>(
  userWeights: ReadonlyMap<T, UserWeights>,
  openRoles: readonly Role[],
): Map<T, Record<RoleCategory, number>> {
  const hasDuplicateOpenRoles = new Set(openRoles).size !== openRoles.length;
  const hasMoreOpenRolesThanUsers = openRoles.length > userWeights.size;
  if (hasDuplicateOpenRoles || hasMoreOpenRolesThanUsers) {
    throw new Error("Invalid open roles");
  }

  const entries = [...userWeights];
  if (entries.some(([, weights]) => !hasValidUserWeights(weights))) {
    throw new Error("Invalid user weights");
  }

  const totalOverallWeight = entries.reduce((sum, [, weights]) => sum + weights.overall, 0);
  if (!Number.isFinite(totalOverallWeight)) {
    throw new Error("Invalid total selection weight");
  }

  const chances = new Map<T, Record<RoleCategory, number>>(entries.map(([user]) => [user, { heal: 0, dps: 0 }]));
  const weights = entries.map(([, userWeight]) => userWeight);
  const roleCategories: RoleCategory[] = openRoles.map((role) => (role.startsWith("heal") ? "heal" : "dps"));

  // P(category) = SUM_over_groups(P(group and category))
  for (const group of groupCombinationProbabilities(weights, roleCategories)) {
    const hasValidAssignmentWeight =
      Number.isFinite(group.totalRoleAssignmentWeight) && group.totalRoleAssignmentWeight > 0;
    if (!hasValidAssignmentWeight) {
      throw new Error("Invalid total role assignment weight");
    }

    // G = "this exact group is selected"
    // R = "this user is assigned this role category"
    // P(R) = SUM_over_groups(P(G) * P(R | G))
    for (const [index, categoryWeights] of group.roleWeightsByPlayer) {
      const chance = chances.get(entries[index][0]);
      if (!chance) {
        throw new Error("Missing user role chances");
      }
      chance.heal += group.probability * (categoryWeights.heal / group.totalRoleAssignmentWeight);
      chance.dps += group.probability * (categoryWeights.dps / group.totalRoleAssignmentWeight);
    }
  }
  return chances;
}
