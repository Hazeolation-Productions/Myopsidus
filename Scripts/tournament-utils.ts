const tournamentDatePattern =
	/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})$/;

export function parseTournamentDate(value: string): Date | null {
	const match = tournamentDatePattern.exec(value);
	if (!match) return null;

	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const hour = Number(match[4]);
	const minute = Number(match[5]);
	const second = Number(match[6] ?? 0);
	const timezone = match[7];
	if (
		!timezone ||
		month < 1 ||
		month > 12 ||
		hour > 23 ||
		minute > 59 ||
		second > 59
	) {
		return null;
	}

	const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
	const daysInMonth = [
		31,
		isLeapYear ? 29 : 28,
		31,
		30,
		31,
		30,
		31,
		31,
		30,
		31,
		30,
		31,
	][month - 1];
	if (daysInMonth === undefined || day < 1 || day > daysInMonth) return null;

	if (timezone !== "Z") {
		const offsetHours = Number(timezone.slice(1, 3));
		const offsetMinutes = Number(timezone.slice(4, 6));
		if (offsetHours > 23 || offsetMinutes > 59) return null;
	}

	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
}
