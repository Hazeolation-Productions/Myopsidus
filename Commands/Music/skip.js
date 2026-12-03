import pkg from 'discord.js';
const { SlashCommandBuilder, EmbedBuilder, Client, Interaction } = pkg;
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const skipCommand = {
    data: new SlashCommandBuilder()
        .setName("skip")
        .setDescription("Skips the current song"),

    /**
     * Executes the skip command upon interaction.
     * @param {Client} client The Discord client instance.
     * @param {Interaction} interaction The interaction object representing the command interaction.
     */
    async execute(client, interaction) {
        // Check if the user is in a voice channel
        if (!getVoiceChannel(interaction)) return interaction.reply("You need to be in a voice channel to skip songs!");

        const queue = getQueue(client, interaction);

        if (!queue?.isPlaying()) return interaction.reply("There are no songs playing in the queue!");
        if (!isInSameVoiceChannel(interaction, queue)) return interaction.reply("You need to be in the same voice channel as the bot!");

        const currentSong = queue.currentTrack;
        if (!currentSong) return interaction.reply("There are no songs playing in the queue!");

        let embed = new EmbedBuilder()
            .setDescription(`${currentSong.title} has been skipped!`)
            .setThumbnail(currentSong.thumbnail);

        queue.node.skip();
        interaction.reply({ embeds: [embed] });
    }
};

export default skipCommand;