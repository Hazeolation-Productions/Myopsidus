import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { BotCommand } from '../../types.js';
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const skipCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('skip')
        .setDescription('Skip the current track'),

    async execute(_client, interaction) {
        if (!getVoiceChannel(interaction)) {
            await interaction.reply({ content: 'Join a voice channel before skipping tracks.', flags: MessageFlags.Ephemeral });
            return;
        }

        const queue = getQueue(_client, interaction);
        if (!queue?.isPlaying() || !queue.currentTrack) {
            await interaction.reply({ content: 'Nothing is playing right now.', flags: MessageFlags.Ephemeral });
            return;
        }
        if (!isInSameVoiceChannel(interaction, queue)) {
            await interaction.reply({ content: 'Join the voice channel the bot is using to control playback.', flags: MessageFlags.Ephemeral });
            return;
        }

        const track = queue.currentTrack;
        if (!queue.node.skip()) {
            await interaction.reply({ content: 'The current track could not be skipped.', flags: MessageFlags.Ephemeral });
            return;
        }

        const embed = new EmbedBuilder()
            .setColor('Green')
            .setDescription(`Skipped [${track.title}](${track.url}).`)
            .setThumbnail(track.thumbnail);
        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }
};

export default skipCommand;
