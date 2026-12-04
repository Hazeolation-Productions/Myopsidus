import assert from "node:assert/strict";
import test from "node:test";
import { parseTournamentDate } from "../Scripts/tournament-utils.js";

test("parses ISO 8601 tournament dates with explicit timezones", () => {
	assert.equal(
		parseTournamentDate("2026-12-05T18:00Z")?.toISOString(),
		"2026-12-05T18:00:00.000Z",
	);
	assert.equal(
		parseTournamentDate("2026-12-05T18:00:30+02:00")?.toISOString(),
		"2026-12-05T16:00:30.000Z",
	);
});

test("rejects malformed, impossible, and timezone-free tournament dates", () => {
	for (const value of [
		"2026-12-05T18:00",
		"2026-02-29T18:00Z",
		"2028-02-30T18:00Z",
		"2026-12-05T24:00Z",
		"2026-12-05T18:00+02:60",
	]) {
		assert.equal(parseTournamentDate(value), null, value);
	}
});
