export interface BotConfig {
	token: string;
	clientId: string;
	guildId: string;
	channels: {
		lfgTrainingChannelId: string;
		lfgTournamentChannelId: string;
		lineupChannelId: string;
		memberChatChannelId: string;
	};
	roles: {
		myopsidusMainRoleId: string;
	};
	users: {
		haze: string;
	};
	MUSIC_DEBUG: boolean;
}
