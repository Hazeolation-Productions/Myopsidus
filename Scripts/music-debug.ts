const sensitiveVoiceFields =
	/("(?:token|secret_key|secretKey|session_id|sessionId|media_session_id|mediaSessionId|server_id|serverId|channel_id|channelId|user_id|userId|ssrc|rtx_ssrc|ip|address|endpoint)"\s*:\s*)(?:"(?:\\.|[^"\\])*"|\[[^\]]*\]|\{[^}]*\}|[^,\s}]+)/gi;

export function redactMusicDebugMessage(message: string): string {
	return message.replace(sensitiveVoiceFields, '$1"[REDACTED]"');
}
