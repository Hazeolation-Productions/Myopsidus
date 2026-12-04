import {
    ActionRowBuilder,
    EmbedBuilder,
    MessageFlags,
    ModalBuilder,
    SlashCommandBuilder,
    TextChannel,
    TextInputBuilder,
    TextInputStyle,
    type ButtonInteraction,
    type ModalSubmitInteraction
} from 'discord.js';
import config from '../../config.js';
import type { BotCommand } from '../../types.js';
import { createTournamentComponents } from '../../Scripts/discord-ui.js';
import { parseTournamentDate } from '../../Scripts/tournament-utils.js';
import { voteStore, type TournamentChoice, type TournamentCounts } from '../../Scripts/vote-store.js';

const tournamentCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('tournament')
        .setDescription('Open a form to post a tournament'),

    async execute(_client, interaction) {
        const modal = new ModalBuilder()
            .setCustomId('tournament:create')
            .setTitle('Post a tournament')
            .addComponents(
                new ActionRowBuilder<TextInputBuilder>().addComponents(
                    new TextInputBuilder()
                        .setCustomId('name')
                        .setLabel('Tournament name')
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(100)
                        .setRequired(true)
                ),
                new ActionRowBuilder<TextInputBuilder>().addComponents(
                    new TextInputBuilder()
                        .setCustomId('date')
                        .setLabel('Date and time (ISO 8601 with timezone)')
                        .setPlaceholder('2026-12-05T18:00Z')
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(35)
                        .setRequired(true)
                ),
                new ActionRowBuilder<TextInputBuilder>().addComponents(
                    new TextInputBuilder()
                        .setCustomId('description')
                        .setLabel('Details (optional)')
                        .setStyle(TextInputStyle.Paragraph)
                        .setMaxLength(1000)
                        .setRequired(false)
                ),
                new ActionRowBuilder<TextInputBuilder>().addComponents(
                    new TextInputBuilder()
                        .setCustomId('link')
                        .setLabel('Information link (optional)')
                        .setPlaceholder('https://example.com')
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(500)
                        .setRequired(false)
                )
            );

        await interaction.showModal(modal);
    }
};

export async function handleTournamentModal(interaction: ModalSubmitInteraction): Promise<void> {
    if (!interaction.inGuild() || !interaction.guild) {
        await interaction.reply({ content: 'Tournament posts can only be created in the team server.', flags: MessageFlags.Ephemeral });
        return;
    }

    const member = await interaction.guild.members.fetch(interaction.user.id);
    if (!member.roles.cache.has(config.roles.myopsidusMainRoleId)) {
        await interaction.reply({ content: 'You do not have permission to post tournaments.', flags: MessageFlags.Ephemeral });
        return;
    }

    const name = interaction.fields.getTextInputValue('name').trim();
    const dateInput = interaction.fields.getTextInputValue('date').trim();
    const description = interaction.fields.getTextInputValue('description').trim();
    const linkInput = interaction.fields.getTextInputValue('link').trim();
    const startsAt = parseTournamentDate(dateInput);
    if (!startsAt || startsAt.getTime() <= Date.now()) {
        await interaction.reply({
            content: 'Enter a future date and time in ISO 8601 format, including its timezone (for example `2026-12-05T18:00Z`).',
            flags: MessageFlags.Ephemeral
        });
        return;
    }

    let link: URL | null = null;
    if (linkInput) {
        try {
            link = new URL(linkInput);
        } catch {
            await interaction.reply({ content: 'The information link must be a valid HTTP or HTTPS URL.', flags: MessageFlags.Ephemeral });
            return;
        }
        if (link.protocol !== 'https:' && link.protocol !== 'http:') {
            await interaction.reply({ content: 'The information link must use HTTP or HTTPS.', flags: MessageFlags.Ephemeral });
            return;
        }
    }

    const channel = await interaction.guild.channels.fetch(config.channels.lfgTournamentChannelId);
    if (!(channel instanceof TextChannel)) {
        throw new TypeError('The configured tournament channel is not a text channel.');
    }

    const timestamp = Math.floor(startsAt.getTime() / 1000);
    const embed = new EmbedBuilder()
        .setColor('Random')
        .setTitle(name)
        .setDescription(
            `${description || 'No extra details provided.'}\n\n` +
            `**Starts**\n<t:${timestamp}:F> · <t:${timestamp}:R>`
        )
        .setFooter({ text: `Posted by ${interaction.user.displayName}` });
    if (link) embed.setURL(link.href);

    const message = await channel.send({
        content: `<@&${config.roles.myopsidusMainRoleId}>`,
        embeds: [embed],
        components: createTournamentComponents({ going: 0, maybe: 0, 'not-going': 0 }),
        allowedMentions: { roles: [config.roles.myopsidusMainRoleId] }
    });
    voteStore.registerTournamentMessage(message.id);

    await interaction.reply({
        content: `Posted **${name}** in <#${channel.id}>. Use the buttons on the post to RSVP.`,
        flags: MessageFlags.Ephemeral
    });
}

export async function handleTournamentButton(interaction: ButtonInteraction): Promise<void> {
    const choice = parseTournamentChoice(interaction.customId.slice('tournament:'.length));
    if (!choice) {
        await interaction.reply({ content: 'That RSVP button is not available.', flags: MessageFlags.Ephemeral });
        return;
    }

    let counts: TournamentCounts;
    try {
        counts = voteStore.voteForTournament(interaction.message.id, interaction.user.id, choice);
    } catch (error) {
        await interaction.reply({
            content: error instanceof Error ? error.message : 'Your RSVP could not be saved.',
            flags: MessageFlags.Ephemeral
        });
        return;
    }

    await interaction.update({ components: createTournamentComponents(counts) });
    await interaction.followUp({
        content: `Your RSVP was saved as **${tournamentChoiceLabel(choice)}**.`,
        flags: MessageFlags.Ephemeral
    });
}

function parseTournamentChoice(value: string): TournamentChoice | null {
    if (value === 'going' || value === 'maybe' || value === 'not-going') return value;
    return null;
}

function tournamentChoiceLabel(choice: TournamentChoice): string {
    switch (choice) {
        case 'going': return 'Going';
        case 'maybe': return 'Maybe';
        case 'not-going': return "Can't go";
    }
}

export default tournamentCommand;
