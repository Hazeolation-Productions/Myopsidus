import type {
    AutocompleteInteraction,
    ChatInputCommandInteraction,
    Client,
    Collection,
    RESTPostAPIChatInputApplicationCommandsJSONBody
} from 'discord.js';
import type { Player } from 'discord-player';

export interface BotCommandData {
    name: string;
    toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody;
}

export interface BotCommand {
    data: BotCommandData;
    execute(client: Client, interaction: ChatInputCommandInteraction): Promise<void> | void;
    autocomplete?(client: Client, interaction: AutocompleteInteraction): Promise<void> | void;
}

declare module 'discord.js' {
    interface Client {
        commands: Collection<string, BotCommand>;
        player: Player;
    }
}
