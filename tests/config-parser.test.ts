import assert from "node:assert/strict";
import test from "node:test";
import { parseBotConfig } from "../Scripts/config-parser.js";

const validConfig = {
	token: "test-token",
	clientId: "application-id",
	guildId: "server-id",
	channels: {
		lfgTrainingChannelId: "training",
		lfgTournamentChannelId: "tournaments",
		lineupChannelId: "lineup",
		memberChatChannelId: "chat",
	},
	roles: { myopsidusMainRoleId: "members" },
	users: { haze: "admin" },
};

test("parses required bot settings and defaults music diagnostics off", () => {
	assert.deepEqual(parseBotConfig(validConfig), {
		...validConfig,
		MUSIC_DEBUG: false,
	});

	assert.equal(
		parseBotConfig({ ...validConfig, MUSIC_DEBUG: true }).MUSIC_DEBUG,
		true,
	);
});

test("rejects malformed configuration instead of silently accepting it", () => {
	assert.throws(() => parseBotConfig([]), /"root" must be an object/);
	assert.throws(
		() => parseBotConfig({ ...validConfig, channels: [] }),
		/"channels" must be an object/,
	);
	assert.throws(
		() => parseBotConfig({ ...validConfig, token: "" }),
		/"token" must be a non-empty string/,
	);
	assert.throws(
		() => parseBotConfig({ ...validConfig, MUSIC_DEBUG: "true" }),
		/"MUSIC_DEBUG" must be a boolean/,
	);
});
