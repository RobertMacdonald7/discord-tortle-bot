import { CosmosClient } from "@azure/cosmos";
import { AzureCliCredential, ManagedIdentityCredential } from "@azure/identity";

import { config, isDevelopment } from "./config";
import type { UserWeights } from "./rng/user-weights";

export type RoleAssignment = {
  role: "heal_boon_1" | "dps_boon_1" | "heal_boon_2" | "dps_boon_2";
  userId: string;
  username: string;
  isPreassigned: boolean;
  weights?: UserWeights;
};

export type RoleAssignments = Map<RoleAssignment["role"], Omit<RoleAssignment, "role">>;

export type RoleAssignmentRecord = {
  id: string;
  guildId: string;
  environment: string;
  createdAt: string;
  assignments: RoleAssignment[];
  eligibleUserIds: string[];
  excludedUserIds: string[];
  /** Weights of every tracked user after this run, keyed by user ID. Absent if they could not be loaded. */
  userWeights?: Record<string, UserWeights>;
};

function getContainer() {
  const endpoint = config.COSMOS_ENDPOINT;
  if (!endpoint) {
    throw new Error("Missing required environment variable: COSMOS_ENDPOINT");
  }

  console.log(
    `Initializing Cosmos role-assignment container with ${isDevelopment() ? "Azure CLI" : "managed identity"} credentials`,
  );
  const client = new CosmosClient({
    endpoint,
    aadCredentials: isDevelopment()
      ? new AzureCliCredential()
      : new ManagedIdentityCredential({ clientId: config.AZURE_CLIENT_ID }),
  });
  return client.database("tortle").container("role-assignments");
}

let container: ReturnType<typeof getContainer> | undefined;

function assignmentsContainer() {
  return (container ??= getContainer());
}

export async function saveRoleAssignment(
  record: Omit<RoleAssignmentRecord, "assignments" | "environment"> & { assignments: RoleAssignments },
): Promise<void> {
  if (!config.COSMOS_ENDPOINT && config.ENVIRONMENT === "development") {
    console.warn("COSMOS_ENDPOINT is not set; role assignments will not be saved in development.");
    return;
  }

  const assignments = [...record.assignments].map(([role, assignment]) => ({ role, ...assignment }));
  const startedAt = Date.now();
  console.log(`Saving role assignment ${record.id} for guild ${record.guildId} (${config.ENVIRONMENT})`);
  await assignmentsContainer().items.create({
    ...record,
    environment: config.ENVIRONMENT,
    assignments,
  });
  console.log(`Saved role assignment ${record.id} in ${Date.now() - startedAt} ms`);
}

/** Get the latest role assignments that were saved with user weights, newest first. */
export async function getRoleAssignments({
  guildId,
  limit,
  environment,
}: {
  guildId: string;
  limit?: number;
  environment?: string;
}): Promise<RoleAssignmentRecord[]> {
  if (!config.COSMOS_ENDPOINT && config.ENVIRONMENT === "development") {
    console.warn("COSMOS_ENDPOINT is not set; role-assignment history is unavailable in development.");
    return [];
  }

  const query = `SELECT * FROM c WHERE c.guildId = @guildId AND c.environment = @environment AND IS_DEFINED(c.userWeights) ORDER BY c.createdAt DESC OFFSET 0 LIMIT @limit`;
  const { resources } = await assignmentsContainer()
    .items.query({
      query,
      parameters: [
        { name: "@guildId", value: guildId },
        { name: "@environment", value: environment ?? config.ENVIRONMENT },
        { name: "@limit", value: limit ?? 10 },
      ],
    })
    .fetchAll();
  return resources as RoleAssignmentRecord[];
}
