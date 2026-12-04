# Myopsidus

Myopsidus is a TypeScript Discord bot for the Splatoon 3 team Myopsidus. It supports team scheduling, tournament announcements, and music playback.

## Features

- Slash commands for team coordination and music playback
- Availability schedules with persistent button-based responses
- Tournament creation through a Discord modal, with button-based RSVPs
- A live music embed with playback controls, progress, and the next queued track
- Discord queue-page buttons and selectable music search results

## Requirements

| Requirement | Version |
| --- | --- |
| Node.js | >=22.12.0 |
| npm | >=10 |

Create a Discord application and bot in the [Discord Developer Portal](https://discord.com/developers/). The bot must be invited to the target server with the permissions listed below.

Music playback requires FFmpeg. The bot includes `ffmpeg-static` as a fallback; if your package manager blocks its install script, install FFmpeg separately and make sure it is available on `PATH`. The bot prints its audio dependency report at startup.

For detailed playback diagnostics, set `"MUSIC_DEBUG": true` in `config.json` before starting the bot. This enables stream and voice-connection debug logs. The bot redacts voice tokens and session keys from these messages; still review logs for private information before sharing them.

## Setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `config.example.json` to `config.json`. Fill in the bot token, application/server IDs, channel IDs, the member role ID, and the admin user ID. `config.json` is ignored by Git and must never be committed.

3. Build and start the bot:

   ```sh
   npm run build
   npm start
   ```

   The build compiles TypeScript into `dist/`. The generated directory is ignored by Git.

4. Register the server slash commands:

   ```sh
   npm run deploy
   ```

   Remove registered commands with `npm run remove-commands`.

## Development

- `npm run check` runs the TypeScript checker without emitting files.
- `npm test` builds the project and runs the Node.js test suite.
- `npm run build` creates the production output in `dist/`.
- Keep the `patches/` folder and `postinstall` script: they apply a DAVE transition fix to `discord-voip@7.2.0`.
- Bot source files are TypeScript. Keep `.js` extensions in relative ESM imports; TypeScript resolves them to the corresponding `.ts` source and the built output runs as native Node.js ESM.

## Commands

| Command | Purpose |
| --- | --- |
| `/cleanup` | Post the weekly availability schedule (member-role access required). |
| `/tournament` | Open a form to announce a tournament (member-role access required). |
| `/changelog` | Browse release notes with an interactive version menu. |
| `/ping` | Check gateway and interaction latency. |
| `/play song` | Add one supported track URL to the queue. |
| `/play playlist` | Add a supported playlist URL to the queue. |
| `/play search` | Search YouTube and choose a result from a menu. |
| `/queue` | View the queue; use Previous/Next buttons to change pages. |
| `/info` | Show the current track and playback progress. |
| `/pause`, `/resume`, `/skip`, `/stop` | Control playback. The now-playing message also has buttons for these actions. |
| `/shuffle` | Shuffle queued tracks. |
| `/jump` | Find a queued track by number, title, or artist with autocomplete. |
| `/loop track`, `/loop queue` | Set track or queue repeat mode. |

### Availability and tournament responses

Availability posts have one button per response. A member can change their response at any time; button labels show the current totals. The bot stores these votes in `data/votes.json` so the daily “unsure” reminder still works after a restart. Keep this ignored runtime data file when preserving votes.

Tournament posts use **Going**, **Maybe**, and **Can’t go** buttons with live counts. The `/tournament` modal asks for the event name, an ISO 8601 date/time with timezone (for example `2026-12-05T18:00Z`), optional details, and an optional HTTP(S) link.

## Discord permissions

Grant only the permissions the bot needs:

- View channels, send messages, read message history, and manage messages in the schedule channel
- Connect and speak in voice channels
- Use application commands

The bot also needs permission to post in the configured tournament, lineup, and member-chat channels. It does not need Administrator permission.

## Configuration

`config.example.json` documents the required configuration shape. Keep your real `config.json` and bot token private. The application validates configuration values at startup and reports missing or malformed settings.

## Contributing and license

See [CONTRIBUTING](./CONTRIBUTING) for the TypeScript workflow and contribution guidance. The project is licensed under the [MIT License](./LICENSE); bundled third-party notices are in [NOTICE](./NOTICE) and [APACHE_LICENSE.txt](./APACHE_LICENSE.txt).
