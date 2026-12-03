import { SpotifyExtractor, AppleMusicExtractor } from '@discord-player/extractor';
import { YoutubeiExtractor } from 'discord-player-youtubei';
import { Player } from 'discord-player';
import config from './config.json' with { type: 'json' };
import fs from 'node:fs';
import path from 'node:path';
import pkg from 'discord.js';

const { Client, GatewayIntentBits, Collection } = pkg;

const __dirname = import.meta.dirname;

// Clear ytdl-core cache without using a platform-specific shell command
fs.rmSync(path.join(__dirname, 'node_modules', '.cache', 'ytdl-core'), { recursive: true, force: true });

// Initialize Client
export const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessageTyping, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessageReactions, GatewayIntentBits.GuildVoiceStates]});

// Load Events from Events folder
const eventsPath = path.join(__dirname, 'Events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

// Run commands when called
for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const { default: event } = await import(`file://${filePath}`);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
    } else {
        client.on(event.name, (...args) => event.execute(client, ...args));
    }
}

// Create command collection
client.commands = new Collection();

// Set FFMPEG path only when no platform-specific path was already configured
if (!process.env.FFMPEG_PATH) {
    process.env.FFMPEG_PATH = process.platform === 'win32' ? "C:\\ffmpeg\\ffmpeg.exe" : "ffmpeg";
}

// Create player and add extractors
client.player = new Player(client, {
    ytdlOptions: {
        quality: "highestaudio",
        highWaterMark: 1 << 25
    }
});

client.player.events.on('error', (queue, error) => {
    console.error(`[Music] Queue error in guild ${queue.guild.id}:`, error);
});
client.player.events.on('playerError', (queue, error, track) => {
    console.error(`[Music] Failed to play "${track.title}" in guild ${queue.guild.id}:`, error);
});

// Add extractors
await client.player.extractors.register(YoutubeiExtractor, { useYoutubeDL: true, logLevel: 'LOW' });
await client.player.extractors.register(SpotifyExtractor);
await client.player.extractors.register(AppleMusicExtractor);

// Load commands from Command folder
const commandsPath = path.join(__dirname, 'Commands');
const commandFiles = fs.readdirSync(commandsPath, { recursive: true }).filter(file => file.endsWith('.js'));

// Add commands to command Collection
for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const { default: command } = await import(`file://${filePath}`);

    // Set new item in command collection
    // key: name, value: exported module
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } else {
        console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}

// Log in to Discord using the token
client.login(config.token);