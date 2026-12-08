import { CosmosClient, type Container } from "@azure/cosmos";
import { AzureCliCredential } from "@azure/identity";
import type { RoleAssignmentRecord } from "../shared/role-assignment.ts";

export function createAssignmentsReader(endpoint: string | undefined) {
  let container: Container | undefined;

  return async function getAssignments(limit: number): Promise<RoleAssignmentRecord[]> {
    if (!endpoint) {
      throw new Error("COSMOS_ENDPOINT is not set. Add it to apps/data-visualizer/.env or your environment.");
    }

    container ??= new CosmosClient({
      endpoint,
      aadCredentials: new AzureCliCredential(),
    })
      .database("tortle")
      .container("role-assignments");

    const { resources } = await container.items
      .query<RoleAssignmentRecord>({
        query: "SELECT TOP @limit * FROM c ORDER BY c.createdAt DESC",
        parameters: [{ name: "@limit", value: limit }],
      })
      .fetchAll();
    return resources;
  };
}
