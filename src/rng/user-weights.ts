import { User } from "discord.js";
import { getRoleAssignments, RoleAssignments } from "../role-assignment-store";

const cachedWeights: Map<string, Map<string, number>> = new Map();

/**
 * Get the weights for each user in a guild based on past role assignments.
 * @param guildId The ID of the guild.
 * @param users The set of users to calculate weights for.
 * @returns A map of user IDs to their calculated weights.
 *
 * @remarks Interleaved operations are not handled, since I only ever run the command sequentially.
 */
export async function getWeights(guildId: string, users: Set<User>) {
  const cached = cachedWeights.get(guildId);
  const needsRebuild =
    !cached || cached.size !== users.size || [...users].some((user) => !cachedWeights.get(guildId)?.has(user.id));

  // Check if we need to rebuild the weights for this guild based on the current users.
  if (cached && !needsRebuild) {
    console.log(`Using cached weights for guild ${guildId}: ${serializeWeights(cached, users)}`);
    return new Map(cached);
  }

  console.log(`Calculating new weights for guild ${guildId}`);

  // get past 5 runs in ascending order (oldest first).
  const pastRuns = (await getRoleAssignments({ guildId, limit: 5 })).reverse();
  console.log(`Retrieved past runs for guild ${guildId}: ${pastRuns.map((run) => run.id).join(", ")}`);

  // Simulate the role assignments for the past runs to calculate initial weights.
  let weights = new Map([...users].map((user) => [user.id, 6]));
  for (const run of pastRuns) {
    const assignments = new Map(run.assignments.map((a) => [a.role, a] as const));
    weights = calculateWeightsForRun(weights, users, assignments);
  }

  cachedWeights.set(guildId, weights);

  return new Map(weights);
}

/**
 * Update the weights for a guild based on the latest role assignments.
 * @param guildId The ID of the guild.
 * @param users The set of users to update weights for.
 * @param run The role assignments from the latest run.
 */
export function updateWeights(guildId: string, users: Set<User>, run: RoleAssignments) {
  if (!cachedWeights.has(guildId)) {
    throw new Error("Weights not initialized for this guild");
  }
  console.log(`Updating weights for guild ${guildId}`);

  const currentWeights = cachedWeights.get(guildId)!;
  const newWeights = calculateWeightsForRun(currentWeights, users, run);
  cachedWeights.set(guildId, newWeights);
}

/**
 * Select a specified number of users based on their weights.
 * @param weights The map of user IDs to their weights.
 * @param count The number of users to select.
 * @returns An array of selected users.
 * @throws If there are not enough unique users or if invalid weights are detected.
 */
export function selectWeightedUsers(weights: Map<string, number>, users: ReadonlySet<User>, count: number): User[] {
  const userWeights = new Map([...users].map((user) => [user, weights.get(user.id) ?? 6]));
  const selectedUsers: User[] = [];

  if (userWeights.size < count) {
    throw new Error(`Not enough unique users to select ${count} users`);
  }

  if ([...userWeights.values()].some((weight) => !Number.isFinite(weight) || weight <= 0)) {
    throw new Error(`Invalid weight detected`);
  }

  console.log(`Selecting ${count} users based on weights`);
  while (selectedUsers.length < count) {
    const totalWeight = userWeights.values().reduce((sum, weight) => sum + weight, 0);

    const rand = Math.random() * totalWeight;

    let cursor = 0;
    for (const [user, weight] of userWeights) {
      cursor += weight;
      if (cursor >= rand) {
        console.log(`Selected user ${user.username} with weight ${weight}`);
        selectedUsers.push(user);
        userWeights.delete(user);
        break;
      }
    }
  }

  if (selectedUsers.length !== count) {
    throw new Error(`Could not select ${count} unique users (found ${selectedUsers.length})`);
  }

  shuffle(selectedUsers);

  return selectedUsers;
}

/**
 * Calculate the updated weights for each user based on the current run of role assignments.
 * @param currentWeights The current weights for each user.
 * @param users The set of users to calculate weights for.
 * @param run The role assignments from the current run.
 * @returns The updated weights for each user.
 */
function calculateWeightsForRun(
  currentWeights: ReadonlyMap<string, number>,
  users: Set<User>,
  run: RoleAssignments,
): Map<string, number> {
  const weights = new Map(currentWeights);
  for (const user of users) {
    // Ensure every user has a weight, default to 6 if not present.
    if (!weights.has(user.id)) {
      weights.set(user.id, 6);
    }
  }

  function isAssigned(userId: string): boolean {
    const assignment = [...run.values()].find((a) => a.userId === userId);
    return !!assignment && !assignment.isPreassigned;
  }

  for (const [userId, weight] of weights.entries()) {
    if (isAssigned(userId)) {
      // Reset the weight for users who were assigned in this run.
      weights.set(userId, 1);
    } else {
      // Increment non-assigned users' weights by 1 to account for the new run (maximum weight is 6).
      weights.set(userId, Math.min(weight + 1, 6));
    }
  }

  console.log(
    `Updated weights for this run: ${serializeWeights(weights, users)}`,
  );
  return weights;
}

function shuffle(array: unknown[]): void {
  console.log(`Shuffling array of length ${array.length}`);

  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

function serializeWeights(weights: Map<string, number>, users: ReadonlySet<User>): string {
  return [...users].map((u) => `${u.username}(${weights.get(u.id) || 0})`).join(", ");
}
