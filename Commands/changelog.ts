import {
    ActionRowBuilder,
    EmbedBuilder,
    MessageFlags,
    SlashCommandBuilder,
    StringSelectMenuBuilder,
    type StringSelectMenuInteraction
} from 'discord.js';
import type { BotCommand } from '../types.js';

const releases = [
    { version: 'v1.0.0', summary: 'Created the bot with `/cleanup` and `/tournament`.' },
    { version: 'v1.0.1', summary: 'Fixed `/tournament` when no optional link was provided.' },
    { version: 'v1.1.0', summary: 'Added music playback, queue controls, and a redesigned `/ping` command.' },
    { version: 'v1.1.1', summary: 'Added track and queue repeat modes, and fixed voice-channel checks and queue pagination.' },
    { version: 'v1.1.2', summary: 'Fixed music playback and improved error reporting.' },
    { version: 'v1.2.0', summary: 'Automated the weekly `/cleanup` schedule and refreshed music playback.' },
    { version: 'v2.0.0', summary: 'Reworked the codebase and published the project on GitHub.' },
    { version: 'v2.0.1', summary: 'Added another availability response and updated dependencies.' },
    { version: 'v2.0.2', summary: 'Fixed missing availability reactions in `/cleanup`.' },
    {
        version: 'v3.0.0',
        summary: 'Full TypeScript refactor, modern Discord interactions, persistent responses, improved music controls, and fixes for search and silent voice playback.'
    }
] as const;

type ReleaseVersion = (typeof releases)[number]['version'];

const releaseDetails: Record<ReleaseVersion, string> = {
    'v1.0.0': 'Created the bot with `/cleanup` and `/tournament`.',
    'v1.0.1': 'Fixed `/tournament` when no optional link was provided.',
    'v1.1.0': 'Added music playback, queue controls, and a redesigned `/ping` command.',
    'v1.1.1': 'Added track and queue repeat modes, and fixed voice-channel checks and queue pagination.',
    'v1.1.2': 'Fixed music playback and improved error reporting.',
    'v1.2.0': 'Automated the weekly `/cleanup` schedule and refreshed music playback.',
    'v2.0.0': 'Reworked the codebase and published the project on GitHub.',
    'v2.0.1': 'Added another availability response and updated dependencies.',
    'v2.0.2': 'Fixed missing availability reactions in `/cleanup`.',
    'v3.0.0': [
        'Completed a full TypeScript refactor and upgraded the bot to Node.js 22 with refreshed dependencies.',
        'Modernized Discord interactions with buttons, menus, and tournament forms; availability and tournament responses now persist.',
        'Improved music search, queue controls, and the live now-playing display. Fixed `/play search` returning no results for keyword queries and silent playback caused by incomplete DAVE transitions.'
    ].map(change => `• ${change}`).join('\n\n')
};

function isReleaseVersion(value: string): value is ReleaseVersion {
    return releases.some(release => release.version === value);
}

function createReleasePayload(version: ReleaseVersion) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId('changelog:version')
        .setPlaceholder('Browse release history')
        .addOptions(releases.map(release => ({
            label: release.version,
            description: release.summary.slice(0, 100),
            value: release.version,
            default: release.version === version
        })));

    return {
        embeds: [
            new EmbedBuilder()
                .setTitle(`${version} release notes`)
                .setDescription(releaseDetails[version])
                .setColor(version === 'v3.0.0' ? 'Green' : 'Blue')
        ],
        components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)]
    };
}

const changelogCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('changelog')
        .setDescription('Browse bot release notes'),

    async execute(_client, interaction) {
        await interaction.reply({
            ...createReleasePayload('v3.0.0'),
            flags: MessageFlags.Ephemeral
        });
    }
};

export async function handleChangelogSelect(interaction: StringSelectMenuInteraction): Promise<void> {
    const version = interaction.values[0];
    if (!version || !isReleaseVersion(version)) {
        await interaction.reply({
            content: 'That release is not available.',
            flags: MessageFlags.Ephemeral
        });
        return;
    }

    await interaction.update(createReleasePayload(version));
}

export default changelogCommand;
