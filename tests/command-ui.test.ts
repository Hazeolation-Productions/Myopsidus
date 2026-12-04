import assert from 'node:assert/strict';
import test from 'node:test';
import { QueryType } from 'discord-player';
import {
    ApplicationCommandOptionType,
    MessageFlags,
    type AutocompleteInteraction,
    type ButtonInteraction,
    type ChatInputCommandInteraction,
    type Client,
    type StringSelectMenuInteraction
} from 'discord.js';
import changelogCommand, { handleChangelogSelect } from '../Commands/changelog.js';
import jumpCommand from '../Commands/Music/jump.js';
import playCommand from '../Commands/Music/play.js';
import { handleQueueButton } from '../Commands/Music/queue.js';

test('changelog opens the latest release in an interactive browser without a version argument', async () => {
    const command = changelogCommand.data.toJSON();

    assert.equal(command.name, 'changelog');
    assert.equal(command.options?.length ?? 0, 0);

    let replyPayload: {
        embeds: Array<{ data: { title?: string } }>;
        flags?: MessageFlags;
    } | undefined;
    const interaction = {
        reply: async (payload: typeof replyPayload) => {
            replyPayload = payload;
        }
    } as unknown as ChatInputCommandInteraction;

    await changelogCommand.execute({} as unknown as Client, interaction);
    assert.equal(replyPayload?.embeds[0]?.data.title, 'v3.0.0 release notes');
    assert.equal(replyPayload?.flags, MessageFlags.Ephemeral);
});

test('/jump enables autocomplete for its queued-track option', () => {
    const command = jumpCommand.data.toJSON();
    const trackOption = command.options?.find(option => option.name === 'track');

    assert.ok(trackOption);
    assert.equal(trackOption.type, ApplicationCommandOptionType.String);
    assert.equal('autocomplete' in trackOption && trackOption.autocomplete, true);
});

test('changelog selection updates the release details and rejects unknown versions', async () => {
    let updatedPayload: {
        embeds: Array<{ data: { title?: string; description?: string } }>;
    } | undefined;
    const validInteraction = {
        values: ['v2.0.0'],
        update: async (payload: typeof updatedPayload) => {
            updatedPayload = payload;
        }
    } as unknown as StringSelectMenuInteraction;

    await handleChangelogSelect(validInteraction);
    assert.equal(updatedPayload?.embeds[0]?.data.title, 'v2.0.0 release notes');

    const latestInteraction = {
        values: ['v3.0.0'],
        update: async (payload: typeof updatedPayload) => {
            updatedPayload = payload;
        }
    } as unknown as StringSelectMenuInteraction;
    await handleChangelogSelect(latestInteraction);
    assert.match(
        updatedPayload?.embeds[0]?.data.description ?? '',
        /silent playback caused by incomplete DAVE transitions/
    );

    let invalidReply: { content?: string } | undefined;
    const invalidInteraction = {
        values: ['v99.0.0'],
        reply: async (reply: typeof invalidReply) => {
            invalidReply = reply;
        }
    } as unknown as StringSelectMenuInteraction;

    await handleChangelogSelect(invalidInteraction);
    assert.equal(invalidReply?.content, 'That release is not available.');
});

test('/jump autocomplete filters queued tracks by title, artist, and number', async () => {
    const tracks = [
        { title: 'Opening Theme', author: 'Composer', duration: '02:00' },
        { title: 'Ocean Drive', author: 'Synth Artist', duration: '03:00' },
        { title: 'Finale', author: 'Orchestra', duration: '04:00' }
    ];
    const queue = { tracks: { toArray: () => tracks } };
    const client = {
        player: { nodes: { get: () => queue } }
    } as unknown as Client;
    let focused = 'synth';
    let respondedChoices: Array<{ name: string; value: string }> = [];
    const interaction = {
        guildId: 'guild',
        options: { getFocused: () => focused },
        respond: async (choices: typeof respondedChoices) => {
            respondedChoices = choices;
        }
    } as unknown as AutocompleteInteraction;

    await jumpCommand.autocomplete?.(client, interaction);
    assert.deepEqual(respondedChoices.map(choice => choice.value), ['2']);

    focused = '3';
    await jumpCommand.autocomplete?.(client, interaction);
    assert.deepEqual(respondedChoices.map(choice => choice.value), ['3']);
});

test('/play search uses AUTO_SEARCH and reports when no tracks match', async () => {
    const queue = { connection: {}, channel: { id: 'voice' } };
    let searchedQuery = '';
    let searchEngine: QueryType | undefined;
    const client = {
        player: {
            nodes: { create: async () => queue },
            search: async (query: string, options: { searchEngine: QueryType }) => {
                searchedQuery = query;
                searchEngine = options.searchEngine;
                return { tracks: [] };
            }
        }
    } as unknown as Client;
    let reply: unknown;
    const interaction = {
        guild: { id: 'guild' },
        member: { voice: { channel: { id: 'voice' } } },
        user: { id: 'requester' },
        options: {
            getSubcommand: () => 'search',
            getString: () => '1800'
        },
        deferReply: async () => undefined,
        editReply: async (content: unknown) => {
            reply = content;
            return {};
        }
    } as unknown as ChatInputCommandInteraction;

    await playCommand.execute(client, interaction);

    assert.equal(searchedQuery, '1800');
    assert.equal(searchEngine, QueryType.AUTO_SEARCH);
    assert.equal(reply, 'No tracks matched that search.');
});

test('/play search adds a selected result and starts playback', async () => {
    const track = {
        title: 'Search result',
        author: 'Artist',
        url: 'https://example.com/track',
        duration: '03:00',
        thumbnail: 'https://example.com/cover.jpg'
    };
    let queuedTrack: typeof track | undefined;
    let currentTrack: typeof track | null = null;
    let playing = false;
    let collectHandler: ((selection: StringSelectMenuInteraction) => Promise<void>) | undefined;
    let selectedPayload: { embeds: Array<{ data: { description?: string } }> } | undefined;
    const queue = {
        connection: {},
        channel: { id: 'voice' },
        guild: { id: 'search-test-guild' },
        deleted: false,
        get currentTrack() {
            return currentTrack;
        },
        tracks: { toArray: () => [] },
        isPlaying: () => playing,
        addTrack: async (value: typeof track) => {
            queuedTrack = value;
        },
        node: {
            play: async () => {
                currentTrack = queuedTrack ?? null;
                playing = true;
            },
            isPaused: () => false,
            createProgressBar: () => '00:00 ━━━━━━━━━━━━ 03:00'
        }
    };
    const client = {
        player: {
            nodes: { create: async () => queue },
            search: async () => ({ tracks: [track] })
        }
    } as unknown as Client;
    const response = {
        createMessageComponentCollector: () => ({
            on: (event: string, handler: (selection: StringSelectMenuInteraction) => Promise<void>) => {
                if (event === 'collect') collectHandler = handler;
            },
            stop: () => undefined
        })
    };
    const interaction = {
        guild: { id: 'guild' },
        member: { voice: { channel: { id: 'voice' } } },
        user: { id: 'requester' },
        options: {
            getSubcommand: () => 'search',
            getString: () => 'search terms'
        },
        deferReply: async () => undefined,
        editReply: async () => response
    } as unknown as ChatInputCommandInteraction;

    await playCommand.execute(client, interaction);
    assert.ok(collectHandler);

    const selection = {
        values: ['0'],
        member: { voice: { channel: { id: 'voice' } } },
        deferUpdate: async () => undefined,
        editReply: async (payload: typeof selectedPayload) => {
            selectedPayload = payload;
            return {};
        }
    } as unknown as StringSelectMenuInteraction;
    await collectHandler(selection);

    assert.equal(queuedTrack, track);
    assert.equal(currentTrack, track);
    assert.equal(playing, true);
    assert.match(selectedPayload?.embeds[0]?.data.description ?? '', /Search result/);
});

test('queue page buttons update valid pages and reject stale pages', async () => {
    const queuedTracks = Array.from({ length: 11 }, (_, index) => ({
        title: `Queued ${index + 1}`,
        url: `https://example.com/${index}`,
        duration: '03:00',
        author: 'Artist'
    }));
    const queue = {
        currentTrack: {
            title: 'Current',
            url: 'https://example.com/current',
            duration: '03:00',
            thumbnail: 'https://example.com/cover.jpg'
        },
        tracks: { size: queuedTracks.length, toArray: () => queuedTracks },
        node: {}
    };
    const client = {
        player: { nodes: { get: () => queue } }
    } as unknown as Client;
    let updatedPayload: { embeds: Array<{ data: { description?: string } }> } | undefined;
    const validInteraction = {
        customId: 'queue:page:1',
        client,
        guildId: 'guild',
        update: async (payload: typeof updatedPayload) => {
            updatedPayload = payload;
        }
    } as unknown as ButtonInteraction;

    await handleQueueButton(validInteraction);
    assert.match(updatedPayload?.embeds[0]?.data.description ?? '', /Queued 11/);

    let invalidReply: { content?: string } | undefined;
    const staleInteraction = {
        customId: 'queue:page:4',
        client,
        guildId: 'guild',
        reply: async (reply: typeof invalidReply) => {
            invalidReply = reply;
        }
    } as unknown as ButtonInteraction;
    await handleQueueButton(staleInteraction);
    assert.equal(
        invalidReply?.content,
        'The queue changed. Run `/queue` to open the current page.'
    );
});
