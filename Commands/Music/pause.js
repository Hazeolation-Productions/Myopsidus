import pkg from 'discord.js';
const { SlashCommandBuilder, Client, Interaction } = pkg;
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const pauseCommand = {
    data: new SlashCommandBuilder()
        .setName("pause")
        .setDescription("Pauses playback"),

    /**
     * Executes the pause command upon interaction.
     * @param {Client} client The Discord client instance.
     * @param {Interaction} interaction The interaction object representing the command interaction.
     */
    async execute(client, interaction) {
        // Check if the user is in a voice channel
        if (!getVoiceChannel(interaction)) return interaction.reply("You need to be in a voice channel to pause playback!");

        const queue = getQueue(client, interaction);

        if (!queue?.isPlaying()) return interaction.reply("There are no songs playing in the queue!");
        if (!isInSameVoiceChannel(interaction, queue)) return interaction.reply("You need to be in the same voice channel as the bot!");

        if (queue.node.isPaused()) return interaction.reply("Playback is already paused!");
        queue.node.setPaused(true);
        interaction.reply("Playback has been paused! Use `/resume` to resume playback.");
    }
};

export default pauseCommand;