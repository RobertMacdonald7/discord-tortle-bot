import type { ChatInputCommandInteraction, User } from "discord.js";

export async function getRaidGroup(interaction: ChatInputCommandInteraction): Promise<Set<User> | undefined> {
  const guild = interaction.guild;
  if (!guild) {
    console.warn("Cannot fetch Raid Group members outside a guild");
    await interaction.editReply({ content: "❌ This command can only be used in a server." });
    return undefined;
  }

  console.log(`Fetching Raid Group members for guild ${guild.id}`);
  const guildRoles = await guild.roles.fetch();
  const role = guildRoles.find((guildRole) => guildRole.name === "Raid Group");
  if (!role) {
    console.warn(`Role "Raid Group" was not found in guild ${guild.id}`);
    await interaction.editReply({ content: `❌ Role "Raid Group" was not found in guild ${guild.id}` });
    return undefined;
  }

  const members = await guild.members.fetch();
  const users = new Set(
    [...members.values()].filter((member) => member.roles.cache.has(role.id)).map((member) => member.user),
  );
  console.log(`Found ${users.size} Raid Group member(s)`);
  return users;
}
