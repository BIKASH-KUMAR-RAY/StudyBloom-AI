type StudyLogEntry = {
  startedAt: Date;
  actualDurationMinutes: number;
};

function getDateKey(date: Date, formatter: Intl.DateTimeFormat) {
  const parts = formatter.formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) throw new Error('Could not determine calendar date for analytics');
  return `${year}-${month}-${day}`;
}

export function buildWeeklyBuckets(logs: StudyLogEntry[], now: Date, timezone: string) {
  const formatter = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const todayKey = getDateKey(now, formatter);
  const [yearValue, monthValue, dayValue] = todayKey.split('-');
  if (!yearValue || !monthValue || !dayValue) throw new Error('Could not parse calendar date for analytics');
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const today = new Date(Date.UTC(year, month - 1, day));
  const dateKeys = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - 6 + index);
    return date.toISOString().slice(0, 10);
  });

  return dateKeys.map((date) => ({
    date,
    minutes: logs
      .filter((log) => getDateKey(log.startedAt, formatter) === date)
      .reduce((total, log) => total + log.actualDurationMinutes, 0),
  }));
}

function addDateKeyDays(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function summarizeStudyStreak(logs: StudyLogEntry[], now: Date, timezone: string) {
  const formatter = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const todayKey = getDateKey(now, formatter);
  const activeDays = [...new Set(
    logs
      .map((log) => getDateKey(log.startedAt, formatter))
      .filter((date) => date <= todayKey),
  )].sort();

  let longestStreakDays = 0;
  let currentRun = 0;
  let previousDay = 0;
  for (const date of activeDays) {
    const day = Date.parse(`${date}T00:00:00.000Z`);
    currentRun = previousDay && day - previousDay === 24 * 60 * 60 * 1000 ? currentRun + 1 : 1;
    longestStreakDays = Math.max(longestStreakDays, currentRun);
    previousDay = day;
  }

  const lastActiveDay = activeDays[activeDays.length - 1];
  const currentStreakDays = lastActiveDay === todayKey || lastActiveDay === addDateKeyDays(todayKey, -1)
    ? currentRun
    : 0;

  return { currentStreakDays, longestStreakDays };
}
