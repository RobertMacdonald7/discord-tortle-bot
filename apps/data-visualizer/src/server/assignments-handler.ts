import type { IncomingMessage, ServerResponse } from "node:http";
import { DEFAULT_RECORD_LIMIT, MAX_RECORD_LIMIT, parseRecordLimit } from "../shared/record-limit.ts";
import type { RoleAssignmentRecord } from "../shared/role-assignment.ts";

export function createAssignmentsHandler(getAssignments: (limit: number) => Promise<RoleAssignmentRecord[]>) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");

    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      res.statusCode = 405;
      res.end(JSON.stringify({ error: "Method not allowed." }));
      return;
    }

    if (!req.url) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: "Missing request URL." }));
      return;
    }

    const limits = new URL(req.url, "http://localhost").searchParams.getAll("limit");
    const limit = limits.length === 0 ? DEFAULT_RECORD_LIMIT : limits.length === 1 ? parseRecordLimit(limits[0]) : null;
    if (limit === null) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: `Record limit must be a whole number between 1 and ${MAX_RECORD_LIMIT}.` }));
      return;
    }

    try {
      const records = await getAssignments(limit);
      res.end(JSON.stringify({ records }));
    } catch (error) {
      console.error("Could not load Cosmos DB role assignments:", error);
      res.statusCode = 500;
      res.end(
        JSON.stringify({
          error:
            "Could not load role assignments. Check COSMOS_ENDPOINT, Azure CLI login, and Cosmos DB permissions. See the server terminal for details.",
        }),
      );
    }
  };
}
