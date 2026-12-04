import {
	MessageFlags,
	SlashCommandBuilder,
	TextChannel,
	type ButtonInteraction,
} from "discord.js";
import config from "../../config.js";
import type { BotCommand } from "../../types.js";
import { createScheduleComponents } from "../../Scripts/discord-ui.js";
import {
	voteStore,
	type ScheduleChoice,
	type ScheduleCounts,
} from "../../Scripts/vote-store.js";

const days = [
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
	"Sunday",
] as const;

const emptyCounts: ScheduleCounts = {
	available: 0,
	unsure: 0,
	"can-sub": 0,
	unavailable: 0,
	"other-games": 0,
};

const cleanupCommand: BotCommand = {
	data: new SlashCommandBuilder()
		.setName("cleanup")
		.setDescription("Post the weekly availability schedule"),

	async execute(_client, interaction) {
		if (!interaction.inGuild() || !interaction.guild) {
			await interaction.reply({
				content: "This command can only be used in the team server.",
				flags: MessageFlags.Ephemeral,
			});
			return;
		}

		const member = await interaction.guild.members.fetch(
			interaction.user.id,
		);
		if (!member.roles.cache.has(config.roles.myopsidusMainRoleId)) {
			await interaction.reply({
				content:
					"You do not have permission to post the availability schedule.",
				flags: MessageFlags.Ephemeral,
			});
			return;
		}

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });
		const channel = await interaction.guild.channels.fetch(
			config.channels.lfgTrainingChannelId,
		);
		if (!(channel instanceof TextChannel)) {
			throw new TypeError(
				"The configured training channel is not a text channel.",
			);
		}

		await prepareChannel(channel);
		await interaction.editReply(
			"The weekly availability schedule has been posted.",
		);
	},
};

export async function prepareChannel(channel: TextChannel): Promise<void> {
	await channel.bulkDelete(50, false);

	const now = new Date();
	const utcWeekday = now.getUTCDay();
	const daysUntilMonday = (8 - utcWeekday) % 7 || 7;
	const monday = new Date(
		Date.UTC(
			now.getUTCFullYear(),
			now.getUTCMonth(),
			now.getUTCDate() + daysUntilMonday,
		),
	);

	for (const [index, day] of days.entries()) {
		const date = new Date(monday);
		date.setUTCDate(monday.getUTCDate() + index);
		const dateKey = date.toISOString().slice(0, 10);
		const timestamp = Math.floor(date.getTime() / 1000);
		const message = await channel.send({
			content: `**${day}** · <t:${timestamp}:D>\nChoose one response to update your availability.`,
			components: createScheduleComponents(dateKey, emptyCounts),
		});
		voteStore.registerScheduleMessage(dateKey, message.id);
	}
}

export async function handleScheduleButton(
	interaction: ButtonInteraction,
): Promise<void> {
	const [, date, rawChoice] = interaction.customId.split(":");
	const choice = parseScheduleChoice(rawChoice);
	if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !choice) {
		await interaction.reply({
			content: "That availability button is no longer valid.",
			flags: MessageFlags.Ephemeral,
		});
		return;
	}

	let counts: ScheduleCounts;
	try {
		counts = voteStore.voteForSchedule(
			date,
			interaction.message.id,
			interaction.user.id,
			choice,
		);
	} catch (error) {
		await interaction.reply({
			content:
				error instanceof Error
					? error.message
					: "Your availability could not be saved.",
			flags: MessageFlags.Ephemeral,
		});
		return;
	}

	await interaction.update({
		components: createScheduleComponents(date, counts),
	});
	await interaction.followUp({
		content: `Your response was saved as **${scheduleChoiceLabel(choice)}**.`,
		flags: MessageFlags.Ephemeral,
	});
}

function parseScheduleChoice(value: string | undefined): ScheduleChoice | null {
	switch (value) {
		case "available":
		case "unsure":
		case "can-sub":
		case "unavailable":
		case "other-games":
			return value;
		default:
			return null;
	}
}

function scheduleChoiceLabel(choice: ScheduleChoice): string {
	switch (choice) {
		case "available":
			return "Available";
		case "unsure":
			return "Unsure";
		case "can-sub":
			return "Can Sub";
		case "unavailable":
			return "Unavailable";
		case "other-games":
			return "Other games";
	}
}

export default cleanupCommand;
