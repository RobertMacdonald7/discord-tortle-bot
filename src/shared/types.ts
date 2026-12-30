export interface UserWeights {
  overall: number;
  heal: number;
  dps: number;
}

export type Role = "heal_boon_1" | "dps_boon_1" | "heal_boon_2" | "dps_boon_2";

export interface RoleAssignment {
  role: Role;
  userId: string;
  username: string;
  isPreassigned: boolean;
  weights?: UserWeights;
}

export type RoleAssignments = Map<RoleAssignment["role"], Omit<RoleAssignment, "role">>;
