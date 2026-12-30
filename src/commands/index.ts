import type { Interaction, SlashCommandBuilder, SlashCommandOptionsOnlyBuilder } from "discord.js";

export interface Command {
  execute: (interaction: Interaction) => Promise<void>;
  data: SlashCommandBuilder | SlashCommandOptionsOnlyBuilder;
}

export const commands: Record<string, Command> = {};
