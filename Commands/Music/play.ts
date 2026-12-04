import { QueryType } from 'discord-player';
import type { SearchQueryType } from 'discord-player';
import {
    ActionRowBuilder,
    ComponentType,
    EmbedBuilder,
    MessageFlags,
    SlashCommandBuilder,
    StringSelectMenuBuilder,
    type ChatInputCommandInteraction,
    type StringSelectMenuInteraction
} from 'discord.js';
import type { BotCommand } from '../../types.js';
import {
    createNowPlayingPayload,
    getVoiceChannel,
    isInSameVoiceChannel,
    setNowPlayingMessage,
    updateNowPlayingMessage
} from '../../Scripts/music-utils.js';

function truncate(value: string | null | undefined, maxLength: number): string {
    const text = value || 'Unknown';
    return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

async function respondWithPlayback(
    queue: Parameters<typeof createNowPlayingPayload>[0],
    interaction: ChatInputCommandInteraction | StringSelectMenuInteraction,
    confirmation: string
): Promise<void> {
    if (await updateNowPlayingMessage(queue)) {
        await interaction.editReply({ content: confirmation, embeds: [], components: [] });
        return;
    }

    const message = await interaction.editReply(createNowPlayingPayload(queue));
    setNowPlayingMessage(queue, message);
}

const playCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('play')
        .setDescription('Play a track or search for one')
        .addSubcommand(subcommand =>
            subcommand
                .setName('song')
                .setDescription('Add a track from a link')
                .addStringOption(option =>
                    option
                        .setName('link')
                        .setDescription('A YouTube, Spotify, or Apple Music track URL')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('playlist')
                .setDescription('Add a playlist from a link')
                .addStringOption(option =>
                    option
                        .setName('link')
                        .setDescription('A YouTube, Spotify, or Apple Music playlist URL')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('search')
                .setDescription('Search YouTube and choose a track')
                .addStringOption(option =>
                    option
                        .setName('keywords')
                        .setDescription('Track title, artist, or other search terms')
                        .setRequired(true)
                )
        ),

    async execute(client, interaction) {
        const voiceChannel = getVoiceChannel(interaction);
        if (!voiceChannel) {
            await interaction.reply({ content: 'Join a voice channel before requesting music.', flags: MessageFlags.Ephemeral });
            return;
        }
        if (!interaction.guild) {
            await interaction.reply({ content: 'Music playback is only available in a server.', flags: MessageFlags.Ephemeral });
            return;
        }

        await interaction.deferReply();
        const queue = await client.player.nodes.create(interaction.guild.id, {
            leaveOnEmptyCooldown: 300000,
            leaveOnEndCooldown: 300000
        });
        if (!queue.connection) {
            await queue.connect(voiceChannel.id);
        } else if (queue.channel?.id !== voiceChannel.id) {
            await interaction.editReply('Join the voice channel the bot is already using.');
            return;
        }

        const subcommand = interaction.options.getSubcommand();
        const embed = new EmbedBuilder().setColor('Random');
        let confirmation: string;

        if (subcommand === 'song') {
            const url = interaction.options.getString('link', true).trim();
            let searchEngine: SearchQueryType;
            if (url.includes('open.spotify.com')) {
                searchEngine = QueryType.SPOTIFY_SONG;
            } else if (url.includes('music.apple.com')) {
                searchEngine = QueryType.APPLE_MUSIC_SONG;
            } else {
                let hostname = '';
                try {
                    hostname = new URL(url).hostname.toLowerCase();
                } catch {
                    // Invalid URLs are handled by the automatic extractor search.
                }
                searchEngine = hostname === 'youtu.be' || /(^|\.)youtube(?:-nocookie)?\.com$/.test(hostname)
                    ? QueryType.YOUTUBE_VIDEO
                    : QueryType.AUTO;
            }

            const result = await client.player.search(url, { requestedBy: interaction.user.id, searchEngine });
            const track = result.tracks[0];
            if (!track) {
                await interaction.editReply('No playable track was found for that link.');
                return;
            }

            await queue.addTrack(track);
            embed
                .setDescription(`Added **[${track.title}](${track.url})** to the queue.`)
                .setThumbnail(track.thumbnail)
                .setFooter({ text: `Duration: ${track.duration}` });
            confirmation = embed.data.description ?? 'Track added to the queue.';
        } else if (subcommand === 'playlist') {
            const url = interaction.options.getString('link', true).trim();
            let searchEngine: SearchQueryType;
            if (url.includes('youtu')) searchEngine = QueryType.YOUTUBE_PLAYLIST;
            else if (url.includes('open.spotify.com')) searchEngine = QueryType.SPOTIFY_PLAYLIST;
            else if (url.includes('music.apple.com')) searchEngine = QueryType.APPLE_MUSIC_PLAYLIST;
            else searchEngine = QueryType.AUTO;

            const result = await client.player.search(url, { requestedBy: interaction.user.id, searchEngine });
            if (result.tracks.length === 0 || !result.playlist) {
                await interaction.editReply('No playable playlist was found for that link.');
                return;
            }

            await queue.addTrack(result.tracks);
            embed
                .setDescription(`Added **${result.tracks.length} tracks** from [${result.playlist.title}](${result.playlist.url}) to the queue.`)
                .setThumbnail(result.playlist.thumbnail);
            confirmation = embed.data.description ?? 'Playlist added to the queue.';
        } else {
            const keywords = interaction.options.getString('keywords', true);
            const result = await client.player.search(keywords, {
                requestedBy: interaction.user.id,
                searchEngine: QueryType.AUTO_SEARCH
            });
            if (result.tracks.length === 0) {
                await interaction.editReply('No tracks matched that search.');
                return;
            }

            const tracks = result.tracks.slice(0, 25);
            const menu = new StringSelectMenuBuilder()
                .setCustomId('play:search-result')
                .setPlaceholder('Choose a track to add to the queue')
                .addOptions(tracks.map((track, index) => ({
                    label: truncate(track.title, 100),
                    description: truncate(track.author, 100),
                    value: String(index)
                })));
            const response = await interaction.editReply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('Random')
                        .setTitle('Choose a search result')
                        .setDescription(`Showing ${tracks.length} of ${result.tracks.length} results.`)
                ],
                components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)]
            });
            const collector = response.createMessageComponentCollector({
                componentType: ComponentType.StringSelect,
                time: 120000
            });

            collector.on('collect', async (selection: StringSelectMenuInteraction) => {
                const trackIndex = Number(selection.values[0]);
                const track = tracks[trackIndex];
                if (!track) {
                    await selection.reply({ content: 'That search result is no longer available.', flags: MessageFlags.Ephemeral });
                    return;
                }
                if (!getVoiceChannel(selection)) {
                    await selection.reply({ content: 'Join a voice channel before requesting music.', flags: MessageFlags.Ephemeral });
                    return;
                }
                if (!isInSameVoiceChannel(selection, queue)) {
                    await selection.reply({ content: 'Join the voice channel the bot is already using.', flags: MessageFlags.Ephemeral });
                    return;
                }

                collector.stop('selected');
                try {
                    await selection.deferUpdate();
                    await queue.addTrack(track);
                    if (!queue.isPlaying()) await queue.node.play();
                    await respondWithPlayback(queue, selection, `Added **${track.title}** to the queue.`);
                } catch (error) {
                    console.error('[Music] Failed to process a selected search result:', error);
                    const response = {
                        content: 'There was a problem adding that track.',
                        flags: MessageFlags.Ephemeral as const
                    };
                    if (selection.replied || selection.deferred) await selection.followUp(response);
                    else await selection.reply(response);
                }
            });

            collector.on('end', async (_collected, reason) => {
                if (reason !== 'time') return;
                try {
                    await response.edit({ components: [] });
                } catch (error) {
                    console.error('[Music] Failed to remove expired search controls:', error);
                }
            });
            return;
        }

        if (!queue.isPlaying()) await queue.node.play();
        await respondWithPlayback(queue, interaction, confirmation);
    }
};

export default playCommand;
