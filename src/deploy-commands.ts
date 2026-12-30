import { REST, Routes } from "discord.js";
import type { Command } from "./commands";

import { config } from "./config";

interface DeployCommandsProps {
  guildId: string;
  commands: Record<string, Command>;
}

const rest = new REST({ version: "10" }).setToken(config.DISCORD_TOKEN);

export async function deployCommands({ guildId, commands }: DeployCommandsProps) {
  const commandsData = Object.values(commands).map((command) => command.data);

  try {
    console.log(`Deploying ${commandsData.length} command(s) to guild ${guildId}`);

    await rest.put(Routes.applicationGuildCommands(config.APP_ID, guildId), {
      body: commandsData,
    });
    console.log(`Deployed ${commandsData.length} command(s) to guild ${guildId}`);
  } catch (error) {
    console.error(`Failed to deploy commands to guild ${guildId}:`, error);
    throw error;
  }
}
