import { REST, Routes, SlashCommandBuilder } from 'discord.js';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import config from '../config.js';
import type { BotCommand } from '../types.js';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isBotCommand(value: unknown): value is BotCommand {
    return isRecord(value) &&
        value.data instanceof SlashCommandBuilder &&
        typeof value.execute === 'function';
}

const commandsPath = path.resolve(import.meta.dirname, '../Commands');
const commandFiles = fs.readdirSync(commandsPath, { recursive: true })
    .filter((file): file is string => typeof file === 'string' && file.endsWith('.js'));
const commands: BotCommand[] = [];

for (const file of commandFiles) {
    const commandUrl = pathToFileURL(path.join(commandsPath, file)).href;
    const imported: unknown = await import(commandUrl);
    if (!isRecord(imported) || !isBotCommand(imported.default)) {
        throw new TypeError(`The command module "${file}" does not export a valid command.`);
    }

    commands.push(imported.default);
    console.info(`Loaded /${imported.default.data.name}`);
}

const rest = new REST({ version: '10' }).setToken(config.token);

try {
    console.info(`Registering ${commands.length} server commands...`);
    await rest.put(
        Routes.applicationGuildCommands(config.clientId, config.guildId),
        { body: commands.map(command => command.data.toJSON()) }
    );
    console.info(`Registered ${commands.length} server commands.`);
} catch (error) {
    console.error('Could not register slash commands:', error);
    process.exitCode = 1;
}
