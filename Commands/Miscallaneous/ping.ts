import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { BotCommand } from '../../types.js';

const pingCommand: BotCommand = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check the bot connection'),

    async execute(client, interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const roundTrip = Date.now() - interaction.createdTimestamp;
        const embed = new EmbedBuilder()
            .setColor('Green')
            .setTitle('Connection status')
            .addFields(
                { name: 'Gateway heartbeat', value: `${client.ws.ping} ms`, inline: true },
                { name: 'Interaction round trip', value: `${roundTrip} ms`, inline: true }
            );

        await interaction.editReply({ embeds: [embed] });
    }
};

export default pingCommand;
