import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { BotCommand } from '../../types.js';
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const jumpCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('jump')
        .setDescription('Jump to a track in the queue')
        .addStringOption(option =>
            option
                .setName('track')
                .setDescription('Search queued tracks by number, title, or artist')
                .setAutocomplete(true)
                .setRequired(true)
        ),

    async autocomplete(client, interaction) {
        const queue = getQueue(client, interaction);
        const search = String(interaction.options.getFocused()).trim().toLocaleLowerCase();
        const choices = queue?.tracks.toArray()
            .map((track, index) => ({
                name: `${index + 1}. ${track.title} · ${track.duration}`.slice(0, 100),
                value: String(index + 1),
                track
            }))
            .filter(choice =>
                !search ||
                String(choice.value).startsWith(search) ||
                choice.track.title.toLocaleLowerCase().includes(search) ||
                choice.track.author.toLocaleLowerCase().includes(search)
            )
            .slice(0, 25)
            .map(({ name, value }) => ({ name, value }));

        await interaction.respond(choices ?? []);
    },

    async execute(_client, interaction) {
        if (!getVoiceChannel(interaction)) {
            await interaction.reply({ content: 'Join a voice channel before changing tracks.', flags: MessageFlags.Ephemeral });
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

        const selectedTrack = interaction.options.getString('track', true);
        const trackNumber = Number(selectedTrack);
        if (!/^\d+$/.test(selectedTrack) || trackNumber < 1) {
            await interaction.reply({
                content: 'Choose a queued track from the autocomplete suggestions.',
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const tracks = queue.tracks.toArray();
        const track = tracks[trackNumber - 1];
        if (!track) {
            await interaction.reply({
                content: `Track ${trackNumber} is not in the queue. There are ${tracks.length} queued tracks.`,
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        if (!queue.node.jump(track)) {
            await interaction.reply({ content: 'That track could not be played.', flags: MessageFlags.Ephemeral });
            return;
        }

        await interaction.reply({ content: `Jumping to **${track.title}**.`, flags: MessageFlags.Ephemeral });
    }
};

export default jumpCommand;
