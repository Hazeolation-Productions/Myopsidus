import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { BotCommand } from '../../types.js';
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const resumeCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('resume')
        .setDescription('Resume the paused track'),

    async execute(_client, interaction) {
        if (!getVoiceChannel(interaction)) {
            await interaction.reply({ content: 'Join a voice channel before resuming playback.', flags: MessageFlags.Ephemeral });
            return;
        }

        const queue = getQueue(_client, interaction);
        if (!queue?.isPlaying()) {
            await interaction.reply({ content: 'Nothing is playing right now.', flags: MessageFlags.Ephemeral });
            return;
        }
        if (!isInSameVoiceChannel(interaction, queue)) {
            await interaction.reply({ content: 'Join the voice channel the bot is using to control playback.', flags: MessageFlags.Ephemeral });
            return;
        }
        if (!queue.node.isPaused()) {
            await interaction.reply({ content: 'Playback is not paused.', flags: MessageFlags.Ephemeral });
            return;
        }

        queue.node.setPaused(false);
        await interaction.reply({ content: 'Playback resumed.', flags: MessageFlags.Ephemeral });
    }
};

export default resumeCommand;
