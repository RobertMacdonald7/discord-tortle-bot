import {
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type Interaction,
} from "discord.js";

import { commandName } from "../config";
import { commands } from ".";
import { deployCommands } from "../deploy-commands";

export const name = commandName("sync_commands");

export const data = new SlashCommandBuilder()
  .setName(name)
  .setDescription("Synchronize this server's bot commands")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .setContexts(InteractionContextType.Guild);

export async function execute(interaction: Interaction) {
  if (!interaction.isChatInputCommand()) {
    console.warn("Interaction is not a ChatInputCommand");
    return;
  }

  if (!interaction.guildId || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({
      content: "❌ You need the Manage Server permission to update commands in this server.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    await deployCommands({ guildId: interaction.guildId, commands });
  } catch (error) {
    console.error(`Error deploying commands to guild ${interaction.guildId}:`, error);
    await interaction.editReply("❌ Failed to update commands. Check the bot logs for details.");
    return;
  }

  await interaction.editReply("✅ Successfully updated this server's bot commands.");
}
