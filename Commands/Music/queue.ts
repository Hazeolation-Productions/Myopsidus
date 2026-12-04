import { MessageFlags, SlashCommandBuilder, type ButtonInteraction } from 'discord.js';
import type { BotCommand } from '../../types.js';
import { createQueuePagePayload, getQueue } from '../../Scripts/music-utils.js';

const queueCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('queue')
        .setDescription('View the current track queue')
        .addIntegerOption(option =>
            option
                .setName('page')
                .setDescription('The queue page to open')
                .setMinValue(1)
        ),

    async execute(_client, interaction) {
        const queue = getQueue(_client, interaction);
        if (!queue?.currentTrack) {
            await interaction.reply({ content: 'Nothing is playing right now.', flags: MessageFlags.Ephemeral });
            return;
        }

        const page = (interaction.options.getInteger('page') ?? 1) - 1;
        const totalPages = Math.max(1, Math.ceil(queue.tracks.size / 10));
        if (page >= totalPages) {
            await interaction.reply({
                content: `That page is not available. The queue has ${totalPages} page${totalPages === 1 ? '' : 's'}.`,
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        await interaction.reply({
            ...createQueuePagePayload(queue, page),
            flags: MessageFlags.Ephemeral
        });
    }
};

export async function handleQueueButton(interaction: ButtonInteraction): Promise<void> {
    const match = /^queue:page:(\d+)$/.exec(interaction.customId);
    const page = match ? Number(match[1]) : Number.NaN;
    const queue = getQueue(interaction.client, interaction);
    if (!queue?.currentTrack || !Number.isInteger(page)) {
        await interaction.reply({ content: 'This queue view is no longer available.', flags: MessageFlags.Ephemeral });
        return;
    }

    const totalPages = Math.max(1, Math.ceil(queue.tracks.size / 10));
    if (page < 0 || page >= totalPages) {
        await interaction.reply({ content: 'The queue changed. Run `/queue` to open the current page.', flags: MessageFlags.Ephemeral });
        return;
    }

    await interaction.update(createQueuePagePayload(queue, page));
}

export default queueCommand;
