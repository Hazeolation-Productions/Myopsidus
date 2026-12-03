import pkg from 'discord.js';
const { SlashCommandBuilder, EmbedBuilder, Client, Interaction } = pkg;
import { getQueue } from '../../Scripts/music-utils.js';

const queueCommand = {
    data: new SlashCommandBuilder()
        .setName("queue")
        .setDescription("Displays the current song queue")
        .addNumberOption(option => 
            option
                .setName("page")
                .setDescription("The page number to view")
                .setMinValue(1)
        ),

    /**
     * Executes the queue command upon interaction.
     * @param {Client} client The Discord client instance.
     * @param {Interaction} interaction The interaction object representing the command interaction.
     */
    async execute(client, interaction) {
        const queue = getQueue(client, interaction);

        if (!queue || !queue.isPlaying()) return interaction.reply("There are no songs playing in the queue!");

        const tracks = queue.tracks.toArray();
        const totalPages = Math.ceil(tracks.length / 10) || 1;
        const requestedPage = interaction.options.getNumber("page") || 1;
        if (!Number.isInteger(requestedPage) || requestedPage < 1) {
            return interaction.reply("Invalid page number!");
        }
        const page = requestedPage - 1;
        if (page + 1 > totalPages) return interaction.reply(`Invalid page number! Right now, there are only ${totalPages} pages.`);

        const queueString = tracks.slice(page * 10, page * 10 + 10).map((song, i) => {
            const requester = song.requestedBy?.id ? `<@${song.requestedBy.id}>` : "Unknown";
            return `**${page * 10 + i + 1}.** \`[${song.duration}]\` ${song.title} -- ${requester}`;
        }).join("\n");

        const currentSong = queue.currentTrack;
        const currentRequester = currentSong?.requestedBy?.id ? `<@${currentSong.requestedBy.id}>` : "Unknown";

        let embed = new EmbedBuilder()
            .setDescription(`**Currently Playing**\n` +
            (currentSong ? `\`[${currentSong.duration}]\` ${currentSong.title} -- ${currentRequester}` : "None") + 
            `\n\n**Queue**\n${queueString || "No tracks queued."}`)
            .setFooter({ text: `Page ${page + 1} of ${totalPages}` })
            .setThumbnail(currentSong?.thumbnail ?? null);

        interaction.reply({ embeds: [embed] });
    }
};

export default queueCommand;