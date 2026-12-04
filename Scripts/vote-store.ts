import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export type ScheduleChoice =
	| "available"
	| "unsure"
	| "can-sub"
	| "unavailable"
	| "other-games";
export type TournamentChoice = "going" | "maybe" | "not-going";

interface ScheduleEntry {
	messageId: string;
	votes: Record<string, ScheduleChoice>;
}

interface VoteData {
	schedule: Record<string, ScheduleEntry>;
	tournaments: Record<string, Record<string, TournamentChoice>>;
}

export interface ScheduleCounts {
	available: number;
	unsure: number;
	"can-sub": number;
	unavailable: number;
	"other-games": number;
}

export interface TournamentCounts {
	going: number;
	maybe: number;
	"not-going": number;
}

const emptyData = (): VoteData => ({ schedule: {}, tournaments: {} });

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScheduleChoice(value: unknown): value is ScheduleChoice {
	return (
		value === "available" ||
		value === "unsure" ||
		value === "other-games" ||
		value === "unavailable" ||
		value === "swag"
	);
}

function isTournamentChoice(value: unknown): value is TournamentChoice {
	return value === "going" || value === "maybe" || value === "not-going";
}

function parseVotes<T extends string>(
	value: unknown,
	isChoice: (choice: unknown) => choice is T,
): Record<string, T> {
	if (!isRecord(value)) throw new TypeError("Vote data must be an object.");
	const votes: Record<string, T> = {};
	for (const [userId, choice] of Object.entries(value)) {
		if (!isChoice(choice))
			throw new TypeError(`Invalid vote stored for user ${userId}.`);
		votes[userId] = choice;
	}
	return votes;
}

function parseData(value: unknown): VoteData {
	if (
		!isRecord(value) ||
		!isRecord(value.schedule) ||
		!isRecord(value.tournaments)
	) {
		throw new TypeError("Vote data file has an invalid structure.");
	}

	const schedule: VoteData["schedule"] = {};
	for (const [date, entry] of Object.entries(value.schedule)) {
		if (!isRecord(entry) || typeof entry.messageId !== "string") {
			throw new TypeError(`Invalid schedule entry for ${date}.`);
		}
		schedule[date] = {
			messageId: entry.messageId,
			votes: parseVotes(entry.votes, isScheduleChoice),
		};
	}

	const tournaments: VoteData["tournaments"] = {};
	for (const [messageId, votes] of Object.entries(value.tournaments)) {
		tournaments[messageId] = parseVotes(votes, isTournamentChoice);
	}

	return { schedule, tournaments };
}

function countChoices<T extends string>(
	choices: readonly T[],
	votes: Record<string, T>,
): Record<T, number> {
	const counts = Object.fromEntries(
		choices.map((choice) => [choice, 0]),
	) as Record<T, number>;
	for (const choice of Object.values(votes)) counts[choice]++;
	return counts;
}

export class VoteStore {
	private readonly filePath: string;
	private data: VoteData;

	constructor(
		filePath = fileURLToPath(
			new URL("../../data/votes.json", import.meta.url),
		),
	) {
		this.filePath = filePath;
		try {
			const serialized: unknown = JSON.parse(
				readFileSync(filePath, "utf8"),
			);
			this.data = parseData(serialized);
		} catch (error) {
			if (isRecord(error) && error.code === "ENOENT") {
				this.data = emptyData();
			} else {
				throw error;
			}
		}
	}

	registerScheduleMessage(date: string, messageId: string): void {
		this.data.schedule[date] = { messageId, votes: {} };
		this.save();
	}

	voteForSchedule(
		date: string,
		messageId: string,
		userId: string,
		choice: ScheduleChoice,
	): ScheduleCounts {
		const entry = this.data.schedule[date];
		if (!entry || entry.messageId !== messageId) {
			throw new Error(
				"This availability message has expired. Ask a moderator to post the current schedule.",
			);
		}
		entry.votes[userId] = choice;
		this.save();
		return countChoices(
			["available", "unsure", "can-sub", "unavailable", "other-games"],
			entry.votes,
		) as ScheduleCounts;
	}

	getUnsureVoters(date: string): string[] {
		const entry = this.data.schedule[date];
		if (!entry) return [];
		return Object.entries(entry.votes)
			.filter(([, choice]) => choice === "unsure")
			.map(([userId]) => userId);
	}

	registerTournamentMessage(messageId: string): void {
		this.data.tournaments[messageId] = {};
		this.save();
	}

	voteForTournament(
		messageId: string,
		userId: string,
		choice: TournamentChoice,
	): TournamentCounts {
		const votes = this.data.tournaments[messageId];
		if (!votes)
			throw new Error("This tournament poll is no longer active.");
		votes[userId] = choice;
		this.save();
		return countChoices(
			["going", "maybe", "not-going"],
			votes,
		) as TournamentCounts;
	}

	getTournamentCounts(messageId: string): TournamentCounts {
		return countChoices(
			["going", "maybe", "not-going"],
			this.data.tournaments[messageId] ?? {},
		) as TournamentCounts;
	}

	private save(): void {
		const directory = path.dirname(this.filePath);
		mkdirSync(directory, { recursive: true });
		const temporaryPath = `${this.filePath}.tmp`;
		writeFileSync(
			temporaryPath,
			JSON.stringify(this.data, null, 2),
			"utf8",
		);
		renameSync(temporaryPath, this.filePath);
	}
}

export const voteStore = new VoteStore();
