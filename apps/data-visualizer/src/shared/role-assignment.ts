export type Environment = "production" | "development";

export type Role = "heal_boon_1" | "dps_boon_1" | "heal_boon_2" | "dps_boon_2";

interface UserWeights {
  overall: number;
  heal: number;
  dps: number;
}

interface RoleAssignment {
  role: Role;
  userId: string;
  username: string;
  isPreassigned: boolean;
  weights?: UserWeights;
}

export interface RoleAssignmentRecord {
  id: string;
  guildId: string;
  environment: Environment;
  createdAt: string;
  assignments: RoleAssignment[];
  eligibleUserIds: string[];
  excludedUserIds: string[];
  /** The user weights before this role assignment */
  previousWeights?: Record<string, UserWeights>;
  /** The updated weights after this role assignment */
  weights?: Record<string, UserWeights>;
}
