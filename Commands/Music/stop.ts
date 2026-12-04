import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { BotCommand } from '../../types.js';
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const stopCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('stop')
        .setDescription('Stop playback and clear the queue'),

    async execute(_client, interaction) {
        if (!getVoiceChannel(interaction)) {
            await interaction.reply({ content: 'Join a voice channel before stopping playback.', flags: MessageFlags.Ephemeral });
            return;
        }

        const queue = getQueue(_client, interaction);
        if (!queue) {
            await interaction.reply({ content: 'There is no active music queue.', flags: MessageFlags.Ephemeral });
            return;
        }
        if (!isInSameVoiceChannel(interaction, queue)) {
            await interaction.reply({ content: 'Join the voice channel the bot is using to control playback.', flags: MessageFlags.Ephemeral });
            return;
        }

        queue.delete();
        await interaction.reply({ content: 'Playback stopped and the queue was cleared.', flags: MessageFlags.Ephemeral });
    }
};

export default stopCommand;
