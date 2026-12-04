import {
	AppleMusicExtractor,
	SpotifyExtractor,
} from "@discord-player/extractor";
import { YoutubeExtractor } from "discord-player-youtubei";
import { Player } from "discord-player";
import { Client, Collection, Events, GatewayIntentBits } from "discord.js";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import config from "./config.js";
import handleInteraction from "./Events/interactionCreate.js";
import handleReady from "./Events/ready.js";
import type { BotCommand } from "./types.js";
import { updateNowPlayingMessage } from "./Scripts/music-utils.js";
import { redactMusicDebugMessage } from "./Scripts/music-debug.js";

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function isBotCommand(value: unknown): value is BotCommand {
	if (!isRecord(value) || !isRecord(value.data)) return false;
	return (
		typeof value.data.name === "string" &&
		typeof value.data.toJSON === "function" &&
		typeof value.execute === "function"
	);
}

const client = new Client({
	intents: [
		GatewayIntentBits.Guilds,
		GatewayIntentBits.GuildMessages,
		GatewayIntentBits.GuildMembers,
		GatewayIntentBits.GuildMessageReactions,
		GatewayIntentBits.GuildVoiceStates,
	],
});

client.commands = new Collection<string, BotCommand>();
client.player = new Player(client);

if (config.MUSIC_DEBUG) {
	client.player.events.on("debug", (_queue, message) => {
		console.debug("[Music Debug]", redactMusicDebugMessage(message));
	});
	client.player.events.on("playerStart", (queue, track) => {
		const dispatcher = queue.dispatcher;
		if (!dispatcher) return;

		const voiceConnection = dispatcher.voiceConnection;
		const audioPlayer = dispatcher.audioPlayer;
		const reportTimer = setTimeout(() => {
			const connectionState = voiceConnection.state;
			const networkingState =
				connectionState.status === "ready"
					? connectionState.networking.state
					: undefined;
			const connectionData =
				networkingState && "connectionData" in networkingState
					? networkingState.connectionData
					: undefined;
			const dave =
				networkingState && "dave" in networkingState
					? networkingState.dave
					: undefined;

			console.info("[Music Transport]", {
				track: track.title,
				voiceStatus: connectionState.status,
				playerStatus: audioPlayer.state.status,
				packetsPlayed:
					connectionData && "packetsPlayed" in connectionData
						? connectionData.packetsPlayed
						: null,
				speaking:
					connectionData && "speaking" in connectionData
						? connectionData.speaking
						: null,
				daveProtocolVersion: dave?.protocolVersion ?? null,
				daveSessionReady: dave?.session?.ready ?? false,
			});
		}, 5000);
		reportTimer.unref();
	});
	console.info("[Music] Detailed playback diagnostics enabled.");
}

client.player.events.on("error", (error) => {
	console.error("[Music] Player error:", error);
});
client.player.events.on("playerError", (queue, error, track) => {
	console.error(
		`[Music] Failed to play "${track.title}" in guild ${queue.guild.id}:`,
		error,
	);
});

const refreshNowPlayingMessage = (
	queue: Parameters<typeof updateNowPlayingMessage>[0],
): void => {
	void updateNowPlayingMessage(queue).catch((error) => {
		console.error(
			`[Music] Failed to refresh now-playing message in guild ${queue.guild.id}:`,
			error,
		);
	});
};

for (const event of [
	"audioTrackAdd",
	"audioTracksAdd",
	"disconnect",
	"emptyQueue",
	"playerFinish",
	"playerPause",
	"playerResume",
	"playerSkip",
	"playerStart",
	"queueDelete",
] as const) {
	client.player.events.on(event, refreshNowPlayingMessage);
}

await client.player.extractors.register(YoutubeExtractor, {});
await client.player.extractors.register(SpotifyExtractor, {});
await client.player.extractors.register(AppleMusicExtractor, {});

const playerDependencies = client.player.scanDeps();
console.info(playerDependencies);
if (playerDependencies.includes("FFmpeg/Avconv not found")) {
	console.error(
		"[Music] FFmpeg was not found. Install FFmpeg or allow the ffmpeg-static binary to be installed.",
	);
}

const commandsPath = path.resolve(import.meta.dirname, "Commands");
const commandFiles = fs
	.readdirSync(commandsPath, { recursive: true })
	.filter(
		(file): file is string =>
			typeof file === "string" && file.endsWith(".js"),
	);

for (const file of commandFiles) {
	const commandUrl = pathToFileURL(path.join(commandsPath, file)).href;
	const imported: unknown = await import(commandUrl);
	if (!isRecord(imported) || !isBotCommand(imported.default)) {
		throw new TypeError(
			`The command module "${file}" does not export a valid command.`,
		);
	}

	client.commands.set(imported.default.data.name, imported.default);
}

client.once(Events.ClientReady, (readyClient) => {
	void handleReady(client, readyClient).catch((error) => {
		console.error("[Startup] Ready handler failed:", error);
	});
});

client.on(Events.InteractionCreate, (interaction) => {
	void handleInteraction(client, interaction).catch((error) => {
		console.error("[Interaction] Unhandled interaction failure:", error);
	});
});

await client.login(config.token);
