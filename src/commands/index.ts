import * as randomRoles from "./random-roles";
import * as flipCoin from "./flip-coin";
import * as syncCommands from "./sync-commands";

export const commands = {
  [randomRoles.name]: randomRoles,
  [flipCoin.name]: flipCoin,
  [syncCommands.name]: syncCommands,
};

export function getCommandDisplayNames() {
  return Object.keys(commands)
    .map((name) => `'${name}'`)
    .join(", ");
}
