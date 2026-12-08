export type Role = "heal_boon_1" | "dps_boon_1" | "heal_boon_2" | "dps_boon_2";

export type RoleAssignmentRecord = {
  id: string;
  guildId: string;
  environment: string;
  createdAt: string;
  assignments: {
    role: Role;
    userId: string;
    username: string;
    isPreassigned: boolean;
  }[];
};
