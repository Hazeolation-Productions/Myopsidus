import { QueueRepeatMode } from 'discord-player';
import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { BotCommand } from '../../types.js';
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const loopCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('loop')
        .setDescription('Choose what should repeat')
        .addSubcommand(subcommand =>
            subcommand
                .setName('track')
                .setDescription('Repeat the current track')
                .addStringOption(option =>
                    option
                        .setName('mode')
                        .setDescription('Turn track repeat on or off')
                        .addChoices(
                            { name: 'Enable', value: 'enable' },
                            { name: 'Disable', value: 'disable' }
                        )
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('queue')
                .setDescription('Repeat the whole queue')
                .addStringOption(option =>
                    option
                        .setName('mode')
                        .setDescription('Turn queue repeat on or off')
                        .addChoices(
                            { name: 'Enable', value: 'enable' },
                            { name: 'Disable', value: 'disable' }
                        )
                        .setRequired(true)
                )
        ),

    async execute(_client, interaction) {
        if (!getVoiceChannel(interaction)) {
            await interaction.reply({ content: 'Join a voice channel before changing repeat mode.', flags: MessageFlags.Ephemeral });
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

        const subcommand = interaction.options.getSubcommand();
        const enabled = interaction.options.getString('mode', true) === 'enable';
        const mode = enabled
            ? subcommand === 'track' ? QueueRepeatMode.TRACK : QueueRepeatMode.QUEUE
            : QueueRepeatMode.OFF;
        queue.setRepeatMode(mode);

        const description = !enabled
            ? 'Repeat is off.'
            : subcommand === 'track' ? 'The current track will repeat.' : 'The queue will repeat.';
        const embed = new EmbedBuilder()
            .setColor(enabled ? 'Green' : 'Orange')
            .setTitle('Repeat settings updated')
            .setDescription(description);
        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }
};

export default loopCommand;
