import assert from "node:assert/strict";
import test from "node:test";
import { redactMusicDebugMessage } from "../Scripts/music-debug.js";

test("redacts voice credentials and session identifiers from debug messages", () => {
	const message =
		'{"token":"voice-token","secret_key":[1,2],"secretKey":{"0":3},"session_id":"session","media_session_id":"media","user_id":"user","ip":"127.0.0.1"}';
	const redacted = redactMusicDebugMessage(message);

	assert.equal(
		redacted,
		'{"token":"[REDACTED]","secret_key":"[REDACTED]","secretKey":"[REDACTED]","session_id":"[REDACTED]","media_session_id":"[REDACTED]","user_id":"[REDACTED]","ip":"[REDACTED]"}',
	);
	assert.doesNotMatch(redacted, /voice-token|"session"|"media"|"user"|127\.0\.0\.1|1,2/);
});
