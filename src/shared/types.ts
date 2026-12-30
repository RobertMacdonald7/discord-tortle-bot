export const roles = ["heal_boon_1", "dps_boon_1", "heal_boon_2", "dps_boon_2"] as const;

export type Role = (typeof roles)[number];

export interface UserWeights {
  overall: number;
  heal: number;
  dps: number;
}

export interface RoleAssignment extends Assignment {
  role: Role;
}

export interface Assignment {
  userId: string;
  username: string;
  isPreassigned: boolean;
  chance?: number;
  weights?: UserWeights;
}

export type RoleAssignments = Map<Role, Assignment>;
