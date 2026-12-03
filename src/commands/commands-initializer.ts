import * as randomRoles from "./random-roles";
import * as flipCoin from "./flip-coin";
import * as syncCommands from "./sync-commands";
import { commands } from ".";

export function initializeCommands() {
  commands[randomRoles.name] = randomRoles;
  commands[flipCoin.name] = flipCoin;
  commands[syncCommands.name] = syncCommands;
}
