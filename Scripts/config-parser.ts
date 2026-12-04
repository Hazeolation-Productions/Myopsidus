import type { BotConfig } from "../types/config.js";

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asRecord(value: unknown, name: string): Record<string, unknown> {
	if (!isRecord(value)) {
		throw new TypeError(`Invalid config.json: "${name}" must be an object.`);
	}
	return value;
}

function requiredString(record: Record<string, unknown>, key: string): string {
	const value = record[key];
	if (typeof value !== "string" || value.length === 0) {
		throw new TypeError(
			`Invalid config.json: "${key}" must be a non-empty string.`,
		);
	}
	return value;
}

export function parseBotConfig(value: unknown): BotConfig {
	const root = asRecord(value, "root");
	const channels = asRecord(root.channels, "channels");
	const roles = asRecord(root.roles, "roles");
	const users = asRecord(root.users, "users");
	const musicDebug = root.MUSIC_DEBUG;
	if (musicDebug !== undefined && typeof musicDebug !== "boolean") {
		throw new TypeError('Invalid config.json: "MUSIC_DEBUG" must be a boolean.');
	}

	return {
		token: requiredString(root, "token"),
		clientId: requiredString(root, "clientId"),
		guildId: requiredString(root, "guildId"),
		channels: {
			lfgTrainingChannelId: requiredString(channels, "lfgTrainingChannelId"),
			lfgTournamentChannelId: requiredString(
				channels,
				"lfgTournamentChannelId",
			),
			lineupChannelId: requiredString(channels, "lineupChannelId"),
			memberChatChannelId: requiredString(channels, "memberChatChannelId"),
		},
		roles: {
			myopsidusMainRoleId: requiredString(roles, "myopsidusMainRoleId"),
		},
		users: {
			haze: requiredString(users, "haze"),
		},
		MUSIC_DEBUG: musicDebug === true,
	};
}
