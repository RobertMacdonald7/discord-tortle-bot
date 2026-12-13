import type { Role, RoleAssignmentRecord } from "../shared/role-assignment.ts";

export const roleLabels = {
  heal_boon_1: "Heal boon 1",
  dps_boon_1: "DPS boon 1",
  heal_boon_2: "Heal boon 2",
  dps_boon_2: "DPS boon 2",
} as const satisfies Record<Role, string>;

export type Player = { id: string; name: string; count: number; heal: number; dps: number };

export function recentAssignments(records: RoleAssignmentRecord[]) {
  const recent = new Map<string, { id: string; name: string; runsSince: number }>();
  const ordered = [...records].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  let previousTime: number | undefined;
  let runsSince = 0;
  ordered.forEach((record, index) => {
    const time = Date.parse(record.createdAt);
    if (time !== previousTime) {
      runsSince = index;
      previousTime = time;
    }
    for (const assignment of record.assignments) {
      if (!recent.has(assignment.userId)) {
        recent.set(assignment.userId, { id: assignment.userId, name: assignment.username, runsSince });
      }
    }
  });

  return [...recent.values()].sort((a, b) => b.runsSince - a.runsSince || a.name.localeCompare(b.name));
}

export function summarize(records: RoleAssignmentRecord[]) {
  const roles = { heal_boon_1: 0, dps_boon_1: 0, heal_boon_2: 0, dps_boon_2: 0 };
  const players = new Map<string, Player>();
  let preassigned = 0;

  for (const record of records) {
    for (const assignment of record.assignments) {
      if (Object.hasOwn(roles, assignment.role)) roles[assignment.role]++;
      if (assignment.isPreassigned) preassigned++;
      let player = players.get(assignment.userId);
      if (!player) {
        player = { id: assignment.userId, name: assignment.username, count: 0, heal: 0, dps: 0 };
        players.set(assignment.userId, player);
      }
      player.count++;
      if (assignment.role === "heal_boon_1" || assignment.role === "heal_boon_2") player.heal++;
      if (assignment.role === "dps_boon_1" || assignment.role === "dps_boon_2") player.dps++;
    }
  }

  return {
    roles,
    players: [...players.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    preassigned,
  };
}
