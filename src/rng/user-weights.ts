import type { User } from "discord.js";
import { getRoleAssignments, type RoleAssignments } from "../role-assignment-store";

export type UserWeights = {
  overall: number;
  heal: number;
  dps: number;
};

const cachedWeights = new Map<string, Record<string, UserWeights>>();

function initialWeight(): UserWeights {
  return { overall: 6, heal: 6, dps: 6 };
}

/**
 * Get the initial weights for a set of users, for when saved weights are unavailable.
 * @param users The set of users who need weights.
 * @returns The weights, keyed by user ID.
 */
export function initialWeights(users: ReadonlySet<User>): Record<string, UserWeights> {
  return Object.fromEntries([...users].map((user) => [user.id, initialWeight()]));
}

/**
 * Get the weights for a guild, as saved with its latest role assignment.
 * @param guildId The ID of the guild.
 * @param users The set of users who need weights. Users without saved weights get the initial weights.
 * @returns The weights, keyed by user ID.
 *
 * @remarks Interleaved operations are not handled, since I only ever run the command sequentially.
 */
export async function getWeights(guildId: string, users: Set<User>): Promise<Record<string, UserWeights>> {
  let weights = cachedWeights.get(guildId);

  if (!weights) {
    console.log(`Loading saved weights for guild ${guildId}`);
    const [latestRun] = await getRoleAssignments({ guildId, limit: 1 });
    // There is no latest run if none has been saved with weights yet.
    weights = latestRun?.userWeights ?? {};
    cachedWeights.set(guildId, weights);
  }

  for (const user of users) {
    weights[user.id] ??= initialWeight();
  }
  console.log(`Weights for guild ${guildId}: ${serializeWeights(weights, users)}`);

  return structuredClone(weights);
}

/**
 * Update the weights for a guild based on the latest role assignments.
 * @param guildId The ID of the guild.
 * @param users The set of users whose weights are logged.
 * @param run The role assignments from the latest run.
 * @returns The updated weights of every user tracked for the guild.
 */
export function updateWeights(guildId: string, users: Set<User>, run: RoleAssignments): Record<string, UserWeights> {
  if (!cachedWeights.has(guildId)) {
    throw new Error("Weights not initialized for this guild");
  }
  console.log(`Updating weights for guild ${guildId}`);

  const currentWeights = cachedWeights.get(guildId)!;
  const newWeights = calculateWeightsForRun(currentWeights, run);
  cachedWeights.set(guildId, newWeights);
  console.log(`Updated weights for guild ${guildId}: ${serializeWeights(newWeights, users)}`);

  return structuredClone(newWeights);
}

function serializeWeights(weights: Readonly<Record<string, UserWeights>>, users: ReadonlySet<User>): string {
  return [...users]
    .map((user) => {
      const weight = weights[user.id];
      if (!weight) throw new Error(`Missing weights for user ${user.id}`);
      return `${user.username}(overall=${weight.overall}, heal=${weight.heal}, dps=${weight.dps})`;
    })
    .join(", ");
}

/**
 * Calculate the updated weights for each user based on the latest role assignments.
 * @param currentWeights The current weights for each user.
 * @param run The role assignments from the latest run.
 * @returns The updated weights for each user.
 */
function calculateWeightsForRun(
  currentWeights: Readonly<Record<string, UserWeights>>,
  run: RoleAssignments,
): Record<string, UserWeights> {
  const newWeights = structuredClone(currentWeights);

  for (const [userId, userWeights] of Object.entries(newWeights)) {
    userWeights.overall = Math.min(userWeights.overall + 1, 6);

    for (const [role, assignment] of run) {
      if (assignment.userId !== userId || assignment.isPreassigned) {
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

  return newWeights;
}
