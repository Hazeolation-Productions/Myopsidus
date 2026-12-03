import pkg from 'discord.js';
const { SlashCommandBuilder, Client, Interaction } = pkg;
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const stopCommand = {
    data: new SlashCommandBuilder()
        .setName("stop")
        .setDescription("Stops playback and clears the queue"),

    /**
     * Executes the stop command upon interaction.
     * @param {Client} client The Discord client instance.
     * @param {Interaction} interaction The interaction object representing the command interaction.
     */
    async execute(client, interaction) {
        // Check if the user is in a voice channel
        if (!getVoiceChannel(interaction)) return interaction.reply("You need to be in a voice channel to stop playback!");

        const queue = getQueue(client, interaction);

        if (!queue) return interaction.reply("There are no songs in the queue!");
        if (!isInSameVoiceChannel(interaction, queue)) return interaction.reply("You need to be in the same voice channel as the bot!");

        await queue.delete();
        interaction.reply("Stopped playing and left the voice channel.");
    }
};

export default stopCommand;