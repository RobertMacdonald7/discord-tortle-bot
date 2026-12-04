import type { Interaction, SlashCommandBuilder, SlashCommandOptionsOnlyBuilder } from "discord.js";

export type Command = {
  execute: (interaction: Interaction) => Promise<void>;
  data: SlashCommandBuilder | SlashCommandOptionsOnlyBuilder;
};

export const commands: Record<string, Command> = {};
