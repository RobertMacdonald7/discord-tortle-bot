export type Role = "heal_boon_1" | "dps_boon_1" | "heal_boon_2" | "dps_boon_2";
export type Environment = "production" | "development";

export type RoleAssignmentRecord = {
  id: string;
  guildId: string;
  environment: Environment;
  createdAt: string;
  assignments: {
    role: Role;
    userId: string;
    username: string;
    isPreassigned: boolean;
    weights?: { overall: number; heal: number; dps: number };
  }[];
};
