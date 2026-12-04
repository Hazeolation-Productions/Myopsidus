import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { ComponentType } from "discord.js";
import { QueryType } from "discord-player";
import { YoutubeExtractor } from "discord-player-youtubei";
import {
	createScheduleComponents,
	createTournamentComponents,
} from "../Scripts/discord-ui.js";
import { VoteStore } from "../Scripts/vote-store.js";

test("YouTube extractor accepts the query type used for keyword searches", async () => {
	const extractor = Object.create(
		YoutubeExtractor.prototype,
	) as YoutubeExtractor;

	assert.equal(await extractor.validate("1800", QueryType.AUTO_SEARCH), true);
	assert.equal(
		await extractor.validate("1800", QueryType.YOUTUBE_SEARCH),
		false,
	);
});

test("schedule votes replace a user choice and persist counts", () => {
	const directory = mkdtempSync(path.join(os.tmpdir(), "myopsidus-votes-"));
	const filePath = path.join(directory, "votes.json");

	try {
		const store = new VoteStore(filePath);
		store.registerScheduleMessage("2030-01-02", "schedule-message");

		assert.deepEqual(
			store.voteForSchedule(
				"2030-01-02",
				"schedule-message",
				"user-1",
				"available",
			),
			{
				available: 1,
				unsure: 0,
				"other-games": 0,
				unavailable: 0,
				swag: 0,
			},
		);
		assert.deepEqual(
			store.voteForSchedule(
				"2030-01-02",
				"schedule-message",
				"user-1",
				"unsure",
			),
			{
				available: 0,
				unsure: 1,
				"other-games": 0,
				unavailable: 0,
				swag: 0,
			},
		);

		const restoredStore = new VoteStore(filePath);
		assert.deepEqual(restoredStore.getUnsureVoters("2030-01-02"), [
			"user-1",
		]);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("schedule votes reject stale message ids", () => {
	const directory = mkdtempSync(path.join(os.tmpdir(), "myopsidus-votes-"));

	try {
		const store = new VoteStore(path.join(directory, "votes.json"));
		store.registerScheduleMessage("2030-01-02", "current-message");

		assert.throws(
			() =>
				store.voteForSchedule(
					"2030-01-02",
					"old-message",
					"user-1",
					"available",
				),
			/availability message has expired/,
		);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("tournament votes replace a choice and survive a store reload", () => {
	const directory = mkdtempSync(
		path.join(os.tmpdir(), "myopsidus-tournament-votes-"),
	);
	const filePath = path.join(directory, "votes.json");

	try {
		const store = new VoteStore(filePath);
		store.registerTournamentMessage("tournament-message");
		store.voteForTournament("tournament-message", "user-1", "going");
		assert.deepEqual(
			store.voteForTournament("tournament-message", "user-1", "maybe"),
			{ going: 0, maybe: 1, "not-going": 0 },
		);
		store.voteForTournament("tournament-message", "user-2", "not-going");

		assert.deepEqual(
			new VoteStore(filePath).getTournamentCounts("tournament-message"),
			{ going: 0, maybe: 1, "not-going": 1 },
		);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("vote store surfaces corrupted persisted choices instead of discarding them", () => {
	const directory = mkdtempSync(
		path.join(os.tmpdir(), "myopsidus-invalid-votes-"),
	);
	const filePath = path.join(directory, "votes.json");

	try {
		writeFileSync(
			filePath,
			JSON.stringify({
				schedule: {},
				tournaments: {
					"tournament-message": { "user-1": "maybe-later" },
				},
			}),
		);

		assert.throws(
			() => new VoteStore(filePath),
			/Invalid vote stored for user user-1/,
		);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("Discord schedule and tournament controls serialize current vote counts", () => {
	const scheduleRows = createScheduleComponents("2030-01-02", {
		available: 2,
		unsure: 1,
		"can-sub": 0,
		unavailable: 3,
		"other-games": 0,
	});
	const tournamentRows = createTournamentComponents({
		going: 4,
		maybe: 1,
		"not-going": 2,
	});
	const scheduleRow = scheduleRows[0];
	const tournamentRow = tournamentRows[0];
	assert.ok(scheduleRow);
	assert.ok(tournamentRow);

	assert.deepEqual(
		scheduleRow.toJSON().components.map((component) => {
			if (
				component.type !== ComponentType.Button ||
				!("label" in component)
			) {
				assert.fail("Expected a labeled button component.");
			}
			return component.label;
		}),
		[
			"Available · 2",
			"Unsure · 1",
			"Other games · 0",
			"Unavailable · 3",
			"Turtle · 0",
		],
	);
	assert.deepEqual(
		tournamentRow.toJSON().components.map((component) => {
			if (
				component.type !== ComponentType.Button ||
				!("label" in component)
			) {
				assert.fail("Expected a labeled button component.");
			}
			return component.label;
		}),
		["Going · 4", "Maybe · 1", "Can't go · 2"],
	);
});
