import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    type Interaction,
    type Message,
    type MessageActionRowComponentBuilder,
    type VoiceBasedChannel
} from 'discord.js';
import type { GuildQueue } from 'discord-player';
import type { Client } from 'discord.js';

const nowPlayingMessages = new Map<string, Message>();

export function getVoiceChannel(interaction: Interaction): VoiceBasedChannel | null {
    const member = interaction.member;
    if (!member || !('voice' in member)) return null;
    return member.voice.channel;
}

export function getQueue(client: Client, interaction: Interaction): GuildQueue | null {
    return interaction.guildId ? client.player.nodes.get(interaction.guildId) : null;
}

export function isInSameVoiceChannel(interaction: Interaction, queue: GuildQueue): boolean {
    const userChannel = getVoiceChannel(interaction);
    const botChannel = queue.channel;
    return Boolean(userChannel && (!botChannel || userChannel.id === botChannel.id));
}

export function createPlaybackControls(isPaused = false): ActionRowBuilder<MessageActionRowComponentBuilder> {
    return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
        new ButtonBuilder()
            .setCustomId('music:pause')
            .setLabel('Pause')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(isPaused),
        new ButtonBuilder()
            .setCustomId('music:resume')
            .setLabel('Resume')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(!isPaused),
        new ButtonBuilder()
            .setCustomId('music:skip')
            .setLabel('Skip')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('music:stop')
            .setLabel('Stop')
            .setStyle(ButtonStyle.Danger)
    );
}

export function createNowPlayingPayload(queue: GuildQueue) {
    const currentTrack = queue.deleted ? null : queue.currentTrack;
    const queuedTracks = queue.tracks.toArray();
    const nextTrack = queuedTracks[0];
    const isPaused = queue.node.isPaused();
    const embed = new EmbedBuilder()
        .setColor('Random')
        .setThumbnail(currentTrack?.thumbnail ?? nextTrack?.thumbnail ?? null)
        .setFooter({
            text: `${queuedTracks.length} track${queuedTracks.length === 1 ? '' : 's'} in queue`
        });

    if (currentTrack) {
        const progress = queue.node.createProgressBar({ queue: false, length: 19 });
        const requester = currentTrack.requestedBy?.id ? `<@${currentTrack.requestedBy.id}>` : 'Unknown';
        embed
            .setTitle(isPaused ? '⏸️ Playback paused' : '▶️ Now playing')
            .setDescription(
                `[${currentTrack.title}](${currentTrack.url})\n` +
                `Duration: ${currentTrack.duration} • Requested by ${requester}\n\n${progress}`
            );
    } else {
        embed
            .setTitle(queue.deleted ? 'Playback stopped' : 'Playback idle')
            .setDescription('Nothing is playing right now.');
    }

    embed.addFields({
        name: 'Up next',
        value: nextTrack
            ? `[${nextTrack.title}](${nextTrack.url}) • ${nextTrack.duration}` +
                (queuedTracks.length > 1 ? `\n${queuedTracks.length - 1} more queued` : '')
            : 'Nothing queued.'
    });

    return {
        embeds: [embed],
        components: currentTrack ? [createPlaybackControls(isPaused)] : []
    };
}

export function setNowPlayingMessage(queue: GuildQueue, message: Message): void {
    nowPlayingMessages.set(queue.guild.id, message);
}

export async function updateNowPlayingMessage(queue: GuildQueue): Promise<boolean> {
    const message = nowPlayingMessages.get(queue.guild.id);
    if (!message) return false;

    try {
        await message.edit(createNowPlayingPayload(queue));
        return true;
    } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 10008) {
            nowPlayingMessages.delete(queue.guild.id);
            return false;
        }
        throw error;
    }
}

export function createQueuePagePayload(queue: GuildQueue, page: number) {
    const queuedTracks = queue.tracks.toArray();
    const currentTrack = queue.currentTrack;
    const totalPages = Math.max(1, Math.ceil(queuedTracks.length / 10));
    const pageTracks = queuedTracks.slice(page * 10, page * 10 + 10);
    const lines = pageTracks.map((track, index) => {
        const requester = track.requestedBy?.id ? `<@${track.requestedBy.id}>` : 'Unknown';
        return `**${page * 10 + index + 1}.** \`${track.duration}\` [${track.title}](${track.url}) — ${requester}`;
    });
    const currentRequester = currentTrack?.requestedBy?.id ? `<@${currentTrack.requestedBy.id}>` : 'Unknown';
    const embed = new EmbedBuilder()
        .setColor('Random')
        .setTitle('Music queue')
        .setDescription(
            `**Now playing**\n${currentTrack
                ? `[${currentTrack.title}](${currentTrack.url}) — ${currentRequester}`
                : 'Nothing is playing.'}\n\n` +
            `**Up next**\n${lines.join('\n') || 'No tracks are waiting.'}`
        )
        .setFooter({ text: `Page ${page + 1} of ${totalPages} · ${queuedTracks.length} queued` })
        .setThumbnail(currentTrack?.thumbnail ?? null);

    const components = totalPages > 1
        ? [new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
            new ButtonBuilder()
                .setCustomId(`queue:page:${page - 1}`)
                .setLabel('Previous')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(page === 0),
            new ButtonBuilder()
                .setCustomId(`queue:page:${page + 1}`)
                .setLabel('Next')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(page + 1 >= totalPages)
        )]
        : [];

    return { embeds: [embed], components };
}
