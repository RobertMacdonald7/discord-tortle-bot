import { REST, Routes } from "discord.js";

import { commands, getCommandDisplayNames } from "./commands";
import { config } from "./config";

const rest = new REST({ version: "10" }).setToken(config.DISCORD_TOKEN);

type DeployCommandsProps = {
  guildId: string;
};

export async function deployCommands({ guildId }: DeployCommandsProps) {
  try {
  const commandsData = Object.values(commands).map((command) => command.data);
  console.log(`Deploying commands: ${getCommandDisplayNames()} to guild ${guildId}`);

  await rest.put(Routes.applicationGuildCommands(config.APP_ID, guildId), {
    body: commandsData,
  });
  console.log(`Deployed ${commandsData.length} command(s) to guild ${guildId}`);
  } catch (error) {
    console.error(`Failed to deploy commands to guild ${guildId}:`, error);
    throw error;
  }
}
