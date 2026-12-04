import { MessageFlags, type ButtonInteraction, type Client, type Interaction } from 'discord.js';
import config from '../config.js';
import { handleChangelogSelect } from '../Commands/changelog.js';
import { handleScheduleButton } from '../Commands/Organisatory/cleanup.js';
import {
    handleTournamentButton,
    handleTournamentModal
} from '../Commands/Organisatory/tournament.js';
import { handleQueueButton } from '../Commands/Music/queue.js';
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../Scripts/music-utils.js';

async function handleMusicButton(client: Client, interaction: ButtonInteraction): Promise<void> {
    if (!getVoiceChannel(interaction)) {
        await interaction.reply({ content: 'Join a voice channel before controlling playback.', flags: MessageFlags.Ephemeral });
        return;
    }

    const queue = getQueue(client, interaction);
    if (!queue?.currentTrack) {
        await interaction.reply({ content: 'Nothing is playing right now.', flags: MessageFlags.Ephemeral });
        return;
    }
    if (!isInSameVoiceChannel(interaction, queue)) {
        await interaction.reply({ content: 'Join the voice channel the bot is using to control playback.', flags: MessageFlags.Ephemeral });
        return;
    }

    switch (interaction.customId) {
        case 'music:pause':
            if (queue.node.isPaused()) {
                await interaction.reply({ content: 'Playback is already paused.', flags: MessageFlags.Ephemeral });
                return;
            }
            await interaction.deferUpdate();
            queue.node.setPaused(true);
            return;
        case 'music:resume':
            if (!queue.node.isPaused()) {
                await interaction.reply({ content: 'Playback is not paused.', flags: MessageFlags.Ephemeral });
                return;
            }
            await interaction.deferUpdate();
            queue.node.setPaused(false);
            return;
        case 'music:skip':
            if (!queue.node.skip()) {
                await interaction.reply({ content: 'The current track could not be skipped.', flags: MessageFlags.Ephemeral });
                return;
            }
            await interaction.deferUpdate();
            return;
        case 'music:stop':
            await interaction.deferUpdate();
            queue.delete();
            return;
        default:
            await interaction.reply({ content: 'That playback control is not supported.', flags: MessageFlags.Ephemeral });
    }
}

async function reportInteractionError(client: Client, interaction: Interaction, error: unknown): Promise<void> {
    console.error('[Interaction] Request failed:', error);
    const response = {
        content: 'Something went wrong while handling that request. Please try again later.',
        flags: MessageFlags.Ephemeral as const
    };

    if (interaction.isRepliable()) {
        try {
            if (interaction.deferred || interaction.replied) await interaction.followUp(response);
            else await interaction.reply(response);
        } catch (replyError) {
            console.error('[Interaction] Could not send the error response:', replyError);
        }
    }

    const admin = client.users.cache.get(config.users.haze);
    if (!admin) return;
    try {
        const detail = error instanceof Error ? error.stack ?? error.message : String(error);
        await admin.send(`Interaction failure in ${interaction.guildId ?? 'DM'}:\n\`\`\`\n${detail.slice(0, 1800)}\n\`\`\``);
    } catch (notificationError) {
        console.error('[Interaction] Could not notify the configured admin:', notificationError);
    }
}

async function handleInteraction(client: Client, interaction: Interaction): Promise<void> {
    try {
        if (interaction.isButton()) {
            if (interaction.customId.startsWith('music:')) {
                await handleMusicButton(client, interaction);
            } else if (interaction.customId.startsWith('schedule:')) {
                await handleScheduleButton(interaction);
            } else if (interaction.customId.startsWith('tournament:')) {
                await handleTournamentButton(interaction);
            } else if (interaction.customId.startsWith('queue:page:')) {
                await handleQueueButton(interaction);
            }
            return;
        }

        if (interaction.isModalSubmit() && interaction.customId === 'tournament:create') {
            await handleTournamentModal(interaction);
            return;
        }

        if (interaction.isStringSelectMenu() && interaction.customId === 'changelog:version') {
            await handleChangelogSelect(interaction);
            return;
        }

        if (interaction.isAutocomplete()) {
            const command = client.commands.get(interaction.commandName);
            if (command?.autocomplete) {
                await command.autocomplete(client, interaction);
            } else {
                await interaction.respond([]);
            }
            return;
        }

        if (!interaction.isChatInputCommand()) return;

        const command = client.commands.get(interaction.commandName);
        if (!command) {
            throw new Error(`No command is registered for "${interaction.commandName}".`);
        }
        await command.execute(client, interaction);
    } catch (error) {
        await reportInteractionError(client, interaction, error);
    }
}

export default handleInteraction;
