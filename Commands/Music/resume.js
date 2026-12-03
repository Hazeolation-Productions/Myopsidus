import pkg from 'discord.js';
const { SlashCommandBuilder, Client, Interaction } = pkg;
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const resumeCommand = {
    data: new SlashCommandBuilder()
        .setName("resume")
        .setDescription("Resumes playback"),

    /**
     * Executes the resume command.
     * @param {Client} client The instance of the Discord bot
     * @param {Interaction} interaction The command interaction
     */
    async execute(client, interaction) {
        // Check if the user is in a voice channel
        if (!getVoiceChannel(interaction)) return interaction.reply("You need to be in a voice channel to resume playback!");

        const queue = getQueue(client, interaction);

        if (!queue?.isPlaying()) return interaction.reply("There are no songs playing in the queue!");
        if (!isInSameVoiceChannel(interaction, queue)) return interaction.reply("You need to be in the same voice channel as the bot!");

        if (!queue.node.isPaused()) return interaction.reply("Playback is not paused!");
        queue.node.setPaused(false);
        interaction.reply("Playback has been resumed! Use `/pause` to pause playback.");
    }
};

export default resumeCommand;