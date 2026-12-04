import { CronJob } from 'cron';
import { ActivityType, EmbedBuilder, TextChannel, type Client } from 'discord.js';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import config from '../config.js';
import { prepareChannel } from '../Commands/Organisatory/cleanup.js';
import { voteStore } from '../Scripts/vote-store.js';

interface BotInfo {
    version: string;
    'previous-version': string;
}

function readBotInfo(filePath: string): BotInfo {
    const parsed: unknown = JSON.parse(readFileSync(filePath, 'utf8'));
    if (
        typeof parsed !== 'object' ||
        parsed === null ||
        !('version' in parsed) ||
        typeof parsed.version !== 'string' ||
        !('previous-version' in parsed) ||
        typeof parsed['previous-version'] !== 'string'
    ) {
        throw new TypeError('botinfo.json must contain version and previous-version strings.');
    }
    return { version: parsed.version, 'previous-version': parsed['previous-version'] };
}

async function getTextChannel(client: Client, channelId: string): Promise<TextChannel> {
    const guild = client.guilds.cache.get(config.guildId) ?? await client.guilds.fetch(config.guildId);
    const channel = await guild.channels.fetch(channelId);
    if (!(channel instanceof TextChannel)) {
        throw new TypeError(`Configured channel ${channelId} is not a text channel.`);
    }
    return channel;
}

async function sendAvailabilityReminder(client: Client): Promise<void> {
    const date = new Date().toISOString().slice(0, 10);
    const unsureVoters = voteStore.getUnsureVoters(date);
    if (unsureVoters.length === 0) return;

    const channel = await getTextChannel(client, config.channels.lineupChannelId);
    await channel.send({
        content: `${unsureVoters.map(userId => `<@${userId}>`).join('\n')}\nPlease update your availability for today.`,
        allowedMentions: { users: unsureVoters }
    });
}

async function handleReady(client: Client, readyClient: Client<true>): Promise<void> {
    const availabilityReminder = CronJob.from({
        cronTime: '0 0 13 * * *',
        timeZone: 'UTC',
        onTick: () => {
            void sendAvailabilityReminder(client).catch(error => {
                console.error('[Schedule] Availability reminder failed:', error);
            });
        }
    });
    const weeklySchedule = CronJob.from({
        cronTime: '0 0 22 * * 0',
        timeZone: 'UTC',
        onTick: async () => {
            try {
                const channel = await getTextChannel(client, config.channels.lfgTrainingChannelId);
                await prepareChannel(channel);
            } catch (error) {
                console.error('[Schedule] Weekly availability schedule failed:', error);
            }
        }
    });

    availabilityReminder.start();
    weeklySchedule.start();

    readyClient.user.setPresence({
        activities: [{ name: 'team coordination and music', type: ActivityType.Listening }],
        status: 'online'
    });

    const botInfoPath = path.resolve(import.meta.dirname, '../../botinfo.json');
    const botInfo = readBotInfo(botInfoPath);
    if (botInfo.version !== botInfo['previous-version']) {
        const channel = await getTextChannel(client, config.channels.memberChatChannelId);
        const embed = new EmbedBuilder()
            .setColor('Green')
            .setTitle(`Myopsidus ${botInfo.version} is available`)
            .setDescription('Use `/changelog` to review the release notes.');
        await channel.send({ embeds: [embed] });

        botInfo['previous-version'] = botInfo.version;
        writeFileSync(botInfoPath, JSON.stringify(botInfo, null, 2), 'utf8');
    }

    console.info(`Ready as ${readyClient.user.tag}`);
}

export default handleReady;
