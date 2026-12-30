import { permutate } from "./rng";
import type { Role, UserWeights } from "../shared/types";

type RoleCategory = "heal" | "dps";
interface SelectionGroup {
  playerIndices: number[];
  probability: number;
}

/**
 * Generates all possible selection groups of players for the given number of roles, along with their probabilities.
 * @param weights The array of user weights.
 * @param numberOfRoles The number of roles to assign.
 * @returns An array of selection groups with player indices and their selection probabilities.
 */
function selectionGroups(weights: readonly UserWeights[], numberOfRoles: number): SelectionGroup[] {
  let groups = new Map<string, SelectionGroup>([["", { playerIndices: [], probability: 1 }]]);

  for (let draw = 0; draw < numberOfRoles; draw++) {
    const nextGroups = new Map<string, SelectionGroup>();
    for (const group of groups.values()) {
      const remainingWeight = weights.reduce(
        (sum, player, index) => sum + (group.playerIndices.includes(index) ? 0 : player.overall),
        0,
      );
      for (const [index, player] of weights.entries()) {
        if (group.playerIndices.includes(index)) {
          continue;
        }

        const probability = group.probability * (player.overall / remainingWeight);
        // Different draw orders that select the same players belong to the same group.
        const playerIndices = [...group.playerIndices, index].sort((a, b) => a - b);
        const key = playerIndices.join(",");
        const existing = nextGroups.get(key);
        if (existing) {
          existing.probability += probability;
        } else {
          nextGroups.set(key, { playerIndices, probability });
        }
      }
    }
    groups = nextGroups;
  }
  return [...groups.values()];
}

/**
 * Generates all possible role arrangements for the given players and roles, along with their weights.
 * @param playerIndices The indices of the players to arrange.
 * @param weights The array of user weights.
 * @param roles The array of role categories to assign.
 * @returns An array of role arrangements with the assigned players and their corresponding weights.
 */
function roleArrangements(playerIndices: number[], weights: readonly UserWeights[], roles: readonly RoleCategory[]) {
  return permutate(playerIndices).map((players) => ({
    players,
    weight: roles.reduce((product, role, index) => product * weights[players[index]][role], 1),
  }));
}

/**
 * Calculates each eligible user's pre-run chance of being assigned each role category.
 * Pass only open roles and eligible users; preassigned users are not part of the random draw.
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
  const roles: RoleCategory[] = openRoles.map((role) => (role.startsWith("heal") ? "heal" : "dps"));

  for (const group of selectionGroups(weights, roles.length)) {
    const arrangements = roleArrangements(group.playerIndices, weights, roles);
    const totalWeight = arrangements.reduce((sum, arrangement) => sum + arrangement.weight, 0);
    if (!Number.isFinite(totalWeight) || totalWeight <= 0) {
      throw new Error("Invalid total role assignment weight");
    }

    for (const arrangement of arrangements) {
      const probability = group.probability * (arrangement.weight / totalWeight);
      for (const [index, role] of roles.entries()) {
        const chance = chances.get(entries[arrangement.players[index]][0]);
        if (!chance) {
          throw new Error("Missing user role chances");
        }
        chance[role] += probability;
      }
    }
  }
  return chances;
}
