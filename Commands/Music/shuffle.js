import pkg from 'discord.js';
const { SlashCommandBuilder, Client, Interaction } = pkg;
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const shuffleCommand = {
    data: new SlashCommandBuilder()
        .setName("shuffle")
        .setDescription("Shuffles the queue"),
    
    /**
     * Executes the shuffle command upon interaction.
     * @param {Client} client The Discord client instance.
     * @param {Interaction} interaction The interaction object representing the command interaction.
     */
    async execute(client, interaction) {
        // Check if the user is in a voice channel
        if (!getVoiceChannel(interaction)) return interaction.reply("You need to be in a voice channel to shuffle the queue!");

        const queue = getQueue(client, interaction);

        if (!queue?.isPlaying()) return interaction.reply("There are no songs in the queue!");
        if (!isInSameVoiceChannel(interaction, queue)) return interaction.reply("You need to be in the same voice channel as the bot!");
        const tracks = queue.tracks.toArray();
        if (tracks.length < 2) return interaction.reply("There are not enough songs in the queue to shuffle!");

        if (typeof queue.enableShuffle === "function") {
            queue.enableShuffle(false);
        } else {
            queue.toggleShuffle?.(false);
        }
        interaction.reply(`Shuffled ${tracks.length} songs in the queue!`);
    }
};

export default shuffleCommand;