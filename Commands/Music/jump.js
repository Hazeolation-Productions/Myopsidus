import pkg from 'discord.js';
const { SlashCommandBuilder, Client, Interaction } = pkg;
import { getQueue, getVoiceChannel, isInSameVoiceChannel } from '../../Scripts/music-utils.js';

const jumpCommand = {
    data: new SlashCommandBuilder()
        .setName("jump")
        .setDescription("Jumps to the specified song in the queue")
        .addNumberOption(option =>
            option
                .setName("track")
                .setDescription("The track number to jump to")
                .setMinValue(1)
                .setRequired(true)
        ),
    
    /**
     * Executes the jump command upon interaction.
     * @param {Client} client The Discord client instance.
     * @param {Interaction} interaction The interaction object representing the command interaction.
     */
    async execute(client, interaction) {
        // Check if the user is in a voice channel
        if (!getVoiceChannel(interaction)) return interaction.reply("You need to be in a voice channel to jump between songs!");

        const queue = getQueue(client, interaction);

        if (!queue?.isPlaying()) return interaction.reply("There are no songs in the queue!");
        if (!isInSameVoiceChannel(interaction, queue)) return interaction.reply("You need to be in the same voice channel as the bot!");

        const track = interaction.options.getNumber("track");
        const tracks = queue.tracks.toArray();
        if (!Number.isInteger(track) || track < 1 || track > tracks.length) return interaction.reply("Invalid track number!");

        if (!queue.node.jump(tracks[track - 1])) return interaction.reply("Could not jump to that track!");
        interaction.reply(`Jumped to track ${track}: **${tracks[track - 1].title}**`);
    }
};

export default jumpCommand;