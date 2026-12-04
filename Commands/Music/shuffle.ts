import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { BotCommand } from '../../types.js';
import { getQueue, getVoiceChannel, isInSameVoiceChannel, updateNowPlayingMessage } from '../../Scripts/music-utils.js';

const shuffleCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('shuffle')
        .setDescription('Shuffle the queued tracks'),

    async execute(_client, interaction) {
        if (!getVoiceChannel(interaction)) {
            await interaction.reply({ content: 'Join a voice channel before shuffling the queue.', flags: MessageFlags.Ephemeral });
            return;
        }

        const queue = getQueue(_client, interaction);
        if (!queue?.currentTrack) {
            await interaction.reply({ content: 'Nothing is playing right now.', flags: MessageFlags.Ephemeral });
            return;
        }
        if (!isInSameVoiceChannel(interaction, queue)) {
            await interaction.reply({ content: 'Join the voice channel the bot is using to control playback.', flags: MessageFlags.Ephemeral });
            return;
        }

        const trackCount = queue.tracks.size;
        if (trackCount < 2) {
            await interaction.reply({ content: 'Add at least two tracks before shuffling.', flags: MessageFlags.Ephemeral });
            return;
        }

        queue.enableShuffle(false);
        await updateNowPlayingMessage(queue);
        await interaction.reply({ content: `Shuffled ${trackCount} queued tracks.`, flags: MessageFlags.Ephemeral });
    }
};

export default shuffleCommand;
