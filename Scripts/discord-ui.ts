import {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	type MessageActionRowComponentBuilder,
} from "discord.js";
import type { ScheduleCounts, TournamentCounts } from "./vote-store.js";

export function createScheduleComponents(date: string, counts: ScheduleCounts) {
	const buttons: ButtonBuilder[] = [
		new ButtonBuilder()
			.setCustomId(`schedule:${date}:available`)
			.setLabel(`Available · ${counts.available}`)
			.setEmoji("✅")
			.setStyle(ButtonStyle.Success),
		new ButtonBuilder()
			.setCustomId(`schedule:${date}:unsure`)
			.setLabel(`Unsure · ${counts.unsure}`)
			.setEmoji("❔")
			.setStyle(ButtonStyle.Secondary),
		new ButtonBuilder()
			.setCustomId(`schedule:${date}:can-sub`)
			.setLabel(`Can Sub · ${counts["can-sub"]}`)
			.setEmoji("🔄")
			.setStyle(ButtonStyle.Primary),
		new ButtonBuilder()
			.setCustomId(`schedule:${date}:unavailable`)
			.setLabel(`Unavailable · ${counts.unavailable}`)
			.setEmoji("❌")
			.setStyle(ButtonStyle.Danger),
		new ButtonBuilder()
			.setCustomId(`schedule:${date}:other-games`)
			.setLabel(`Other Games · ${counts["other-games"]}`)
			.setEmoji({ name: "swag_turt", id: "1238515638327050331" })
			.setStyle(ButtonStyle.Secondary),
	];

	return [
		new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
			buttons,
		),
	];
}

export function createTournamentComponents(counts: TournamentCounts) {
	const buttons: ButtonBuilder[] = [
		new ButtonBuilder()
			.setCustomId("tournament:going")
			.setLabel(`Going · ${counts.going}`)
			.setEmoji("✅")
			.setStyle(ButtonStyle.Success),
		new ButtonBuilder()
			.setCustomId("tournament:maybe")
			.setLabel(`Maybe · ${counts.maybe}`)
			.setEmoji("❔")
			.setStyle(ButtonStyle.Secondary),
		new ButtonBuilder()
			.setCustomId("tournament:not-going")
			.setLabel(`Can't go · ${counts["not-going"]}`)
			.setEmoji("❌")
			.setStyle(ButtonStyle.Danger),
	];

	return [
		new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
			buttons,
		),
	];
}
