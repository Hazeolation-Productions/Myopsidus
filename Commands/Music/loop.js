import { QueueRepeatMode } from 'discord-player';
import pkg from 'discord.js';
const { SlashCommandBuilder, EmbedBuilder, Client, Interaction } = pkg;
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const loopCommand = {
    data: new SlashCommandBuilder()
        .setName("loop")
        .setDescription("Loop the song or the queue")
        .addSubcommand(subcommand => 
            subcommand
                .setName("track")
                .setDescription("Loop the current song")
                .addStringOption(option =>
                    option
                        .setName("toggle")
                        .setDescription("Whether queue loop should be enabled or disabled")
                        .addChoices(
                            { name: "enable", value: "enable" },
                            { name: "disable", value: "disable" }
                        )
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand => 
            subcommand
                .setName("queue")
                .setDescription("Loop the queue")
                .addStringOption(option =>
                    option
                        .setName("toggle")
                        .setDescription("Whether queue loop should be enabled or disabled")
                        .addChoices(
                            { name: "enable", value: "enable" },
                            { name: "disable", value: "disable" }
                        )
                        .setRequired(true)
                )
        ),

    /**
     * Executes the loop command upon interaction.
     * @param {Client} client The Discord client instance.
     * @param {Interaction} interaction The interaction object representing the command interaction.
     */
    async execute(client, interaction) {
        // Check if the user is in a voice channel
        if (!getVoiceChannel(interaction)) return interaction.reply("You need to be in a voice channel to change loop settings!");

        const queue = getQueue(client, interaction);
        if (!queue?.isPlaying()) return interaction.reply("There are no songs playing in the queue!");
        if (!isInSameVoiceChannel(interaction, queue)) return interaction.reply("You need to be in the same voice channel as the bot!");

        let subcommand = interaction.options.getSubcommand();
        let embed = new EmbedBuilder()
            .setTitle("Changed loop");

        if (subcommand === "track") {
            let option = interaction.options.getString("toggle");
            if (option === "enable") {
                queue.setRepeatMode(QueueRepeatMode.TRACK);
                embed.setDescription("🟢 Loop is now ENABLED (track).");
            } else {
                queue.setRepeatMode(QueueRepeatMode.OFF);
                embed.setDescription("🔴 Loop is now DISABLED.");
            } 

        } else if (subcommand === "queue") {
            let option = interaction.options.getString("toggle");
            if (option === "enable") {
                queue.setRepeatMode(QueueRepeatMode.QUEUE);
                embed.setDescription("🟢 Loop is now ENABLED (queue).");
            } else {
                queue.setRepeatMode(QueueRepeatMode.OFF);
                embed.setDescription("🔴 Loop is now DISABLED.");
            }
        }

        interaction.reply({ embeds: [embed] });
    }
};

export default loopCommand;