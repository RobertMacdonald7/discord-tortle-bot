import type { User } from "discord.js";
import { getRoleAssignments, type RoleAssignments } from "../role-assignment-store";

export type UserWeights = {
  overall: number;
  heal: number;
  dps: number;
};

const cachedWeights = new Map<string, Map<string, UserWeights>>();
/**
 * Get the weights for each user in a guild based on past role assignments.
 * @param guildId The ID of the guild.
 * @param users The set of users to calculate weights for.
 * @returns A map of user IDs to their calculated weights.
 *
 * @remarks Interleaved operations are not handled, since I only ever run the command sequentially.
 */
export async function getWeights(guildId: string, users: Set<User>): Promise<Map<string, UserWeights>> {
  const cached = cachedWeights.get(guildId);
  const needsRebuild =
    !cached || cached.size !== users.size || [...users].some((user) => !cachedWeights.get(guildId)?.has(user.id));

  // Check if we need to rebuild the weights for this guild based on the current users.
  if (!needsRebuild) {
    console.log(`Using cached weights for guild ${guildId}: ${serializeWeights(cached, users)}`);
    return copyWeights(cached);
  }

  console.log(`Calculating new weights for guild ${guildId}`);

  // Overall recovery needs five guild runs; category recovery needs each user's last five random assignments.
  const histories = await Promise.all([
    getRoleAssignments({ guildId, limit: 5 }),
    ...[...users].map((user) => getRoleAssignments({ guildId, limit: 5, userId: user.id })),
  ]);
  const pastRuns = [...new Map(histories.flat().map((run) => [run.id, run])).values()].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  console.log(`Retrieved past runs for guild ${guildId}: ${pastRuns.map((run) => run.id).join(", ")}`);

  // Simulate the role assignments for the past runs to calculate initial weights.
  let weights = createInitialWeights(users);
  for (const run of pastRuns) {
    const assignments = new Map(run.assignments.map((a) => [a.role, a] as const));
    weights = calculateWeightsForRun(weights, users, assignments);
  }

  cachedWeights.set(guildId, weights);
  console.log(`Calculated weights for guild ${guildId}: ${serializeWeights(weights, users)}`);

  return copyWeights(weights);
}

/**
 * Update the weights for a guild based on the latest role assignments.
 * @param guildId The ID of the guild.
 * @param users The set of users to update weights for.
 * @param run The role assignments from the latest run.
 */
export function updateWeights(guildId: string, users: Set<User>, run: RoleAssignments): void {
  if (!cachedWeights.has(guildId)) {
    throw new Error("Weights not initialized for this guild");
  }
  console.log(`Updating weights for guild ${guildId}`);

  const currentWeights = cachedWeights.get(guildId)!;
  const newWeights = calculateWeightsForRun(currentWeights, users, run);
  cachedWeights.set(guildId, newWeights);
  console.log(`Updated weights for guild ${guildId}: ${serializeWeights(newWeights, users)}`);
}

function copyWeights(weights: ReadonlyMap<string, UserWeights>): Map<string, UserWeights> {
  return new Map([...weights].map(([userId, weight]) => [userId, { ...weight }]));
}

function serializeWeights(weights: ReadonlyMap<string, UserWeights>, users: ReadonlySet<User>): string {
  return [...users]
    .map((user) => {
      const weight = weights.get(user.id);
      if (!weight) throw new Error(`Missing weights for user ${user.id}`);
      return `${user.username}(overall=${weight.overall}, heal=${weight.heal}, dps=${weight.dps})`;
    })
    .join(", ");
}

function createInitialWeights(users: Set<User>): Map<string, UserWeights> {
  return new Map([...users].map((user) => [user.id, { overall: 6, heal: 6, dps: 6 }]));
}

/**
 * Calculate the updated weights for each user based on the latest role assignments.
 * @param currentWeights The current weights for each user.
 * @param users The set of users to update weights for.
 * @param run The role assignments from the latest run.
 * @returns The updated weights for each user.
 */
function calculateWeightsForRun(
  currentWeights: ReadonlyMap<string, UserWeights>,
  users: Set<User>,
  run: RoleAssignments,
): Map<string, UserWeights> {
  const newWeights = copyWeights(currentWeights);

  for (const user of users) {
    const userWeights = newWeights.get(user.id);

    if (!userWeights) {
      continue;
    }

    userWeights.overall = Math.min(userWeights.overall + 1, 6);

    for (const [role, assignment] of run) {
      if (assignment.userId !== user.id || assignment.isPreassigned) {
        continue;
      }

      userWeights.overall = 1;
      switch (role) {
        case "heal_boon_1":
        case "heal_boon_2":
          userWeights.heal = 1;
          userWeights.dps = Math.min(userWeights.dps + 1, 6);
          break;
        case "dps_boon_1":
        case "dps_boon_2":
          userWeights.dps = 1;
          userWeights.heal = Math.min(userWeights.heal + 1, 6);
          break;
      }
    }
  }

  console.log(`Calculated new weights for run: ${serializeWeights(newWeights, users)}`);

  return newWeights;
}
