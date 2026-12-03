export function getVoiceChannel(interaction) {
    return interaction.member?.voice?.channel ?? null;
}

export function getQueue(client, interaction) {
    return client.player.nodes.get(interaction.guild);
}

export function isInSameVoiceChannel(interaction, queue) {
    const userChannel = getVoiceChannel(interaction);
    const botChannel = queue?.connection?.channel;
    return Boolean(userChannel && (!botChannel || userChannel.id === botChannel.id));
}
