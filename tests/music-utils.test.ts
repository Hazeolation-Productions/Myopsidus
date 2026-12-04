import assert from "node:assert/strict";
import test from "node:test";
import type { GuildQueue } from "discord-player";
import type { Message } from "discord.js";
import {
	createNowPlayingPayload,
	createQueuePagePayload,
	setNowPlayingMessage,
	updateNowPlayingMessage,
} from "../Scripts/music-utils.js";

interface TrackStub {
	title: string;
	url: string;
	duration: string;
	thumbnail: string;
	author: string;
	requestedBy: { id: string };
}

let queueNumber = 0;

function makeTrack(title: string, index = 0): TrackStub {
	return {
		title,
		url: `https://example.com/${index}`,
		duration: "03:00",
		thumbnail: "https://example.com/cover.jpg",
		author: "Artist",
		requestedBy: { id: "requester" },
	};
}

function makeQueue(
	currentTrack: TrackStub | null,
	tracks: TrackStub[],
	paused = false,
): GuildQueue {
	return {
		deleted: false,
		guild: { id: `test-guild-${++queueNumber}` },
		currentTrack,
		tracks: { toArray: () => tracks },
		node: {
			isPaused: () => paused,
			createProgressBar: () => "00:30 ━━━──────────── 03:00",
		},
	} as unknown as GuildQueue;
}

test("now-playing payload shows current/next tracks and pause-aware controls", () => {
	const queue = makeQueue(makeTrack("Current", 1), [makeTrack("Next", 2)]);
	const payload = createNowPlayingPayload(queue);
	const embed = payload.embeds[0];

	assert.ok(embed);
	assert.equal(embed.data.title, "▶️ Now playing");
	assert.match(embed.data.description ?? "", /\[Current\]/);
	assert.match(embed.data.fields?.[0]?.value ?? "", /\[Next\]/);

	const buttons = payload.components[0]?.toJSON().components;
	assert.deepEqual(
		buttons?.map((button) => ("custom_id" in button ? button.custom_id : null)),
		["music:pause", "music:resume", "music:skip", "music:stop"],
	);

	const pausedPayload = createNowPlayingPayload(
		makeQueue(makeTrack("Current"), [], true),
	);
	assert.equal(pausedPayload.embeds[0]?.data.title, "⏸️ Playback paused");
	const pausedButtons = pausedPayload.components[0]?.toJSON().components;
	assert.equal(pausedButtons?.[0]?.disabled, true);
	assert.equal(pausedButtons?.[1]?.disabled, false);
});

test("queue pagination shows only the requested ten-track page", () => {
	const queuedTracks = Array.from({ length: 12 }, (_, index) =>
		makeTrack(`Queued ${index + 1}`, index + 1),
	);
	const queue = makeQueue(makeTrack("Current"), queuedTracks);
	const firstPage = createQueuePagePayload(queue, 0);
	const lastPage = createQueuePagePayload(queue, 1);

	assert.match(firstPage.embeds[0]?.data.description ?? "", /Queued 10/);
	assert.doesNotMatch(firstPage.embeds[0]?.data.description ?? "", /Queued 11/);
	assert.match(lastPage.embeds[0]?.data.description ?? "", /Queued 11/);
	assert.match(lastPage.embeds[0]?.data.footer?.text ?? "", /Page 2 of 2/);

	const lastPageButtons = lastPage.components[0]?.toJSON().components;
	assert.equal(lastPageButtons?.[0]?.disabled, false);
	assert.equal(lastPageButtons?.[1]?.disabled, true);
});

test("now-playing updates remove expired messages but surface other failures", async () => {
	const expiredQueue = makeQueue(makeTrack("Current"), []);
	const expiredMessage = {
		edit: async () => {
			throw Object.assign(new Error("Unknown Message"), { code: 10008 });
		},
	} as unknown as Message;
	setNowPlayingMessage(expiredQueue, expiredMessage);

	assert.equal(await updateNowPlayingMessage(expiredQueue), false);
	assert.equal(await updateNowPlayingMessage(expiredQueue), false);

	const failingQueue = makeQueue(makeTrack("Current"), []);
	const permissionError = Object.assign(new Error("Missing permissions"), {
		code: 50013,
	});
	const failingMessage = {
		edit: async () => {
			throw permissionError;
		},
	} as unknown as Message;
	setNowPlayingMessage(failingQueue, failingMessage);

	await assert.rejects(updateNowPlayingMessage(failingQueue), permissionError);
});
