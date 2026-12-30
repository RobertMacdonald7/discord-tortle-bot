import type { Interaction } from "discord.js";
import { InteractionContextType, SlashCommandBuilder } from "discord.js";

import { commandName } from "../config";

export const name = commandName("flip_coin");

export const data = new SlashCommandBuilder()
  .setName(name)
  .setDescription("Flips a coin and returns the result")
  .setContexts(InteractionContextType.Guild);

export async function execute(interaction: Interaction) {
  if (!interaction.isChatInputCommand()) {
    console.warn(`${name}: Interaction is not a ChatInputCommand`);
    return;
  }

  console.log(`Running ${name} for guild ${interaction.guildId ?? "DM"}`);
  const result = Math.random() < 0.5 ? "Heads" : "Tails";
  await interaction.reply({
    content: `The coin landed on **${result}**.`,
  });
}
