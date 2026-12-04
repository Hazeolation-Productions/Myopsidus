import { REST, Routes } from 'discord.js';
import config from '../config.js';

const rest = new REST({ version: '10' }).setToken(config.token);

try {
    await rest.put(Routes.applicationCommands(config.clientId), { body: [] });
    await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body: [] });
    console.info('Removed global and server slash commands.');
} catch (error) {
    console.error('Could not remove slash commands:', error);
    process.exitCode = 1;
}
