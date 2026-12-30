import { InteractionContextType, SlashCommandBuilder } from "discord.js";
import type { Interaction, ChatInputCommandInteraction, User } from "discord.js";

import { commandName } from "../config";
import { saveRoleAssignment } from "../role-assignment-store";
import type { RoleAssignment, RoleAssignments } from "../role-assignment-store";
import { getWeights, selectWeightedUsers, updateWeights } from "../rng/user-weights";

export const name = commandName("random_roles");

const options = {
  healBoon1: "heal_boon_1",
  dpsBoon1: "dps_boon_1",
  healBoon2: "heal_boon_2",
  dpsBoon2: "dps_boon_2",
  excludeUser1: "exclude_user_1",
  excludeUser2: "exclude_user_2",
} as const;
type PreAssignedRole = (typeof options)[keyof typeof options];

export const data = new SlashCommandBuilder()
  .setName(name)
  .setDescription("Assigns random raid roles to members of 'Raid Group'")
  .addUserOption((option) =>
    option.setName(options.healBoon1).setDescription("Select a user to assign as Heal Boon 1").setRequired(false),
  )
  .addUserOption((option) =>
    option.setName(options.dpsBoon1).setDescription("Select a user to assign as DPS Boon 1").setRequired(false),
  )
  .addUserOption((option) =>
    option.setName(options.healBoon2).setDescription("Select a user to assign as Heal Boon 2").setRequired(false),
  )
  .addUserOption((option) =>
    option.setName(options.dpsBoon2).setDescription("Select a user to assign as DPS Boon 2").setRequired(false),
  )
  .addUserOption((option) =>
    option
      .setName(options.excludeUser1)
      .setDescription("Select a user to exclude from role assignment")
      .setRequired(false),
  )
  .addUserOption((option) =>
    option
      .setName(options.excludeUser2)
      .setDescription("Select a user to exclude from role assignment")
      .setRequired(false),
  )
  .setContexts(InteractionContextType.Guild);

export async function execute(interaction: Interaction) {
  if (!interaction.isChatInputCommand()) {
    console.warn(`${name}: Interaction is not a ChatInputCommand`);
    return;
  }

  console.log(`Running ${name} for guild ${interaction.guildId ?? "DM"}`);

  await interaction.deferReply();

  const excludedUsers = getExcludedUsers(interaction);
  const preAssignedUsers = await getPreAssignedUsers(interaction);

  if (excludedUsers.intersection(new Set(preAssignedUsers.values())).size > 0) {
    await interaction.editReply({
      content: "❌ Excluded users cannot be pre-assigned",
    });
    throw new Error("Excluded users cannot be pre-assigned");
  }

  const raidGroupUsers = await getRaidGroup(interaction);
  const eligibleUsers = raidGroupUsers.difference(excludedUsers).difference(new Set(preAssignedUsers.values()));
  console.log(
    `Eligible users: ${eligibleUsers.size}. Excluded users: ${excludedUsers.size}. Pre-assigned users: ${preAssignedUsers.size}. Raid Group users: ${raidGroupUsers.size}`,
  );

  if (eligibleUsers.size < 4 - preAssignedUsers.size) {
    await interaction.editReply({
      content: `❌ At least ${4 - preAssignedUsers.size} eligible members of 'Raid Group' are needed to assign random roles (found ${eligibleUsers.size}).`,
    });
    console.log("Sent insufficient Raid Group members response");
    return;
  }

  const weights = await getWeights(interaction.guildId ?? "", raidGroupUsers);
  const assignments = assignRandomRoles(eligibleUsers, preAssignedUsers, weights);

  await interaction.editReply({ content: formatAssignments(assignments) });

  updateWeights(interaction.guildId ?? "", raidGroupUsers, assignments);

  console.log("Sent randomized role assignments");

  void saveRoleAssignment({
    id: interaction.id,
    guildId: interaction.guildId ?? "",
    createdAt: interaction.createdAt.toISOString(),
    assignments,
    eligibleUserIds: [...eligibleUsers].map((user) => user.id),
    excludedUserIds: [...excludedUsers].map((user) => user.id),
  }).catch((error) => {
    console.error(`Could not save role assignments for interaction ${interaction.id}:`, error);
  });
}

// Shared for all guilds - fine for now since I just use it for my raid group.
const raidGroup: Set<User> = new Set();

async function getRaidGroup(interaction: ChatInputCommandInteraction): Promise<Set<User>> {
  if (raidGroup.size > 0) {
    console.log(`Using cached Raid Group members (${raidGroup.size})`);
    return raidGroup;
  }

  const guild = interaction.guild;
  if (!guild) {
    console.warn("Cannot fetch Raid Group members outside a guild");
    return raidGroup;
  }

  console.log(`Fetching role members for guild ${guild.id}`);
  await guild?.members.fetch();
  const role = guild?.roles.cache.find((r) => r.name === "Raid Group");

  if (!role) {
    console.warn(`Role "Raid Group" was not found in guild ${guild.id}`);
    await interaction.editReply({
      content: `❌ Role "Raid Group" was not found in guild ${guild.id}`,
    });
    throw new Error(`Role "Raid Group" not found in guild ${guild.id}`);
  }

  for (const member of role.members.values()) {
    raidGroup.add(member.user);
  }
  console.log(`Found ${raidGroup.size} Raid Group member(s)`);

  return raidGroup;
}

function assignRandomRoles(
  users: Set<User>,
  preAssignedUsers: Map<PreAssignedRole, User>,
  weights: Map<string, number>
): RoleAssignments {
  const roles: RoleAssignment["role"][] = [options.healBoon1, options.dpsBoon1, options.healBoon2, options.dpsBoon2];
  const selectedUsers = selectWeightedUsers(weights, users, roles.length - preAssignedUsers.size);

  return new Map(
    roles.map((role) => {
      const user = preAssignedUsers.get(role) ?? selectedUsers.shift()!;
      return [
        role,
        {
          userId: user.id,
          username: user.username,
          isPreassigned: preAssignedUsers.has(role),
          weight: weights.get(user.id),
        },
      ];
    }),
  );
}

export function formatAssignments(assignments: RoleAssignments): string {
  function userIdFor(role: RoleAssignment["role"]): string {
    const assignment = assignments.get(role);
    if (!assignment) {
      throw new Error(`Missing assignment for role ${role}`);
    }
    return assignment.userId;
  }

  return [
    "Random Roles",
    "",
    `Heal Boon1: <@${userIdFor(options.healBoon1)}>`,
    `DPS Boon1: <@${userIdFor(options.dpsBoon1)}>`,
    "",
    `Heal Boon2: <@${userIdFor(options.healBoon2)}>`,
    `DPS Boon2: <@${userIdFor(options.dpsBoon2)}>`,
  ].join("\n");
}

function getExcludedUsers(interaction: ChatInputCommandInteraction): Set<User> {
  const excludedUsers: Set<User> = new Set();

  const excludeUser1 = interaction.options.getUser(options.excludeUser1);
  const excludeUser2 = interaction.options.getUser(options.excludeUser2);

  if (excludeUser1) excludedUsers.add(excludeUser1);
  if (excludeUser2) excludedUsers.add(excludeUser2);

  return excludedUsers;
}

async function getPreAssignedUsers(interaction: ChatInputCommandInteraction): Promise<Map<PreAssignedRole, User>> {
  const preAssignedUsers: Map<PreAssignedRole, User> = new Map();

  const healBoon1 = interaction.options.getUser(options.healBoon1);
  const dpsBoon1 = interaction.options.getUser(options.dpsBoon1);
  const healBoon2 = interaction.options.getUser(options.healBoon2);
  const dpsBoon2 = interaction.options.getUser(options.dpsBoon2);

  if (healBoon1) preAssignedUsers.set(options.healBoon1, healBoon1);
  if (dpsBoon1) preAssignedUsers.set(options.dpsBoon1, dpsBoon1);
  if (healBoon2) preAssignedUsers.set(options.healBoon2, healBoon2);
  if (dpsBoon2) preAssignedUsers.set(options.dpsBoon2, dpsBoon2);

  const users = [...preAssignedUsers.values()];
  if (users.some((user, index, arr) => arr.indexOf(user) !== index)) {
    await interaction.editReply({
      content: "❌ Duplicate pre-assigned users detected",
    });

    throw new Error("Duplicate pre-assigned users detected");
  }

  return preAssignedUsers;
}
