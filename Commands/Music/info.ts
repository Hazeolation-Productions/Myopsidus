import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { BotCommand } from '../../types.js';
import { getQueue } from '../../Scripts/music-utils.js';

const infoCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('info')
        .setDescription('Show the current track and playback progress'),

    async execute(_client, interaction) {
        const queue = getQueue(_client, interaction);
        if (!queue?.isPlaying() || !queue.currentTrack) {
            await interaction.reply({ content: 'Nothing is playing right now.', flags: MessageFlags.Ephemeral });
            return;
        }

        const track = queue.currentTrack;
        const progress = queue.node.createProgressBar({ queue: false, length: 19 });
        const embed = new EmbedBuilder()
            .setColor('Random')
            .setTitle(queue.node.isPaused() ? 'Playback paused' : 'Now playing')
            .setDescription(`[${track.title}](${track.url})\n\n${progress}`)
            .setThumbnail(track.thumbnail);

        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }
};

export default infoCommand;
