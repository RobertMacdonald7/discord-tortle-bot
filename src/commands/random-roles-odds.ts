import { InteractionContextType, SlashCommandBuilder, type Interaction, type User } from "discord.js";

import { roleSelectionChances } from "../rng/role-chances";
import { getWeights } from "../rng/user-weights";
import { roles } from "../shared/types";
import { getRaidGroup } from "../shared/raid-group";
import { commandName } from "../config";

export const name = commandName("random-roles-odds");

export const data = new SlashCommandBuilder()
  .setName(name)
  .setDescription("Show each member's chance of receiving each role category")
  .setContexts(InteractionContextType.Guild);

export function formatRoleChances(chances: ReadonlyMap<User, { heal: number; dps: number }>): string[] {
  const header = "Random role chances (no exclusions or preassignments)";
  const rows = [...chances].map(([user, chance]) => ({
    username: user.username.replace(/[\s`]/gu, " "),
    heal: `${(chance.heal * 100).toFixed(2)}%`,
    dps: `${(chance.dps * 100).toFixed(2)}%`,
  }));
  const usernameWidth = rows.reduce((width, row) => Math.max(width, row.username.length), "Member".length);
  const tableHeader = `${"Member".padEnd(usernameWidth)} | ${"Heal".padStart(7)} | ${"DPS".padStart(7)}`;
  const messages: string[] = [];
  let message = `${header}\n\`\`\`\n${tableHeader}`;

  for (const row of rows) {
    const line = `${row.username.padEnd(usernameWidth)} | ${row.heal.padStart(7)} | ${row.dps.padStart(7)}`;
    if (message.length + 1 + line.length + "\n```".length > 2000) {
      messages.push(`${message}\n\`\`\``);
      message = `${header} (continued)\n\`\`\`\n${tableHeader}`;
    }
    message += `\n${line}`;
  }

  messages.push(`${message}\n\`\`\``);
  return messages;
}

export async function execute(interaction: Interaction) {
  if (!interaction.isChatInputCommand()) {
    console.warn(`${name}: Interaction is not a ChatInputCommand`);
    return;
  }

  console.log(`Running ${name} for guild ${interaction.guildId ?? "DM"}`);

  await interaction.deferReply();

  let messages: string[];
  try {
    const raidGroupUsers = await getRaidGroup(interaction);
    if (!raidGroupUsers) {
      return;
    }
    if (raidGroupUsers.size < roles.length) {
      await interaction.editReply({
        content: `❌ At least ${roles.length} members of 'Raid Group' are needed to calculate odds (found ${raidGroupUsers.size}).`,
      });
      return;
    }

    if (!interaction.guildId) {
      throw new Error("Missing guild ID");
    }
    const weights = await getWeights(interaction.guildId, raidGroupUsers);
    const userWeights = new Map(
      [...raidGroupUsers].map((user) => {
        const weight = weights[user.id];
        if (!weight) {
          throw new Error(`Missing weights for user ${user.id}`);
        }
        return [user, weight] as const;
      }),
    );
    messages = formatRoleChances(roleSelectionChances(userWeights, roles));
  } catch (error) {
    console.error(`Could not calculate role odds for interaction ${interaction.id}:`, error);
    await interaction.editReply({ content: "❌ Could not calculate role odds. Check the bot logs for details." });
    return;
  }

  await interaction.editReply({ content: messages[0], allowedMentions: { parse: [] } });
  for (const content of messages.slice(1)) {
    await interaction.followUp({ content, allowedMentions: { parse: [] } });
  }
}
