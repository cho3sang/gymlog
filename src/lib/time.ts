/**
 * The server runs in UTC, so every date shown to a user has to be formatted in
 * the user's own time zone. The browser reports it through the `tz` cookie.
 */
export const TIME_ZONE_COOKIE = "tz";
export const DEFAULT_TIME_ZONE = "UTC";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_MS = 24 * 60 * 60 * 1000;

export function resolveTimeZone(...candidates: (string | null | undefined)[]) {
  for (const candidate of candidates) {
    if (!candidate) continue;

    try {
      new Intl.DateTimeFormat("en-US", { timeZone: candidate });
      return candidate;
    } catch {
      // Not a real IANA zone, so try the next source.
    }
  }

  return DEFAULT_TIME_ZONE;
}

export function formatDate(
  date: Date,
  timeZone: string,
  { long = false }: { long?: boolean } = {}
) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(long ? { weekday: "short", year: "numeric" } : {}),
    timeZone,
  }).format(date);
}

export function formatTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(date);
}

function zonedParts(date: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      weekday: "short",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );

  return {
    weekday: WEEKDAYS.indexOf(parts.weekday),
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

function offsetMs(date: Date, timeZone: string) {
  const p = zonedParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Midnight on Sunday in the given zone, as a UTC instant. `weeksAgo` steps back
 * by calendar week, so weeks containing a DST change are still correct.
 */
export function startOfWeek(now: Date, timeZone: string, weeksAgo = 0) {
  const p = zonedParts(now, timeZone);
  const wallClock = Date.UTC(
    p.year,
    p.month - 1,
    p.day - p.weekday - weeksAgo * 7
  );

  // The offset at the boundary can differ from the offset now.
  const guess = new Date(wallClock - offsetMs(new Date(wallClock), timeZone));
  return new Date(wallClock - offsetMs(guess, timeZone));
}

export function formatDaysAgo(date: Date, now: Date, timeZone: string) {
  const a = zonedParts(date, timeZone);
  const b = zonedParts(now, timeZone);
  const days = Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) -
      Date.UTC(a.year, a.month - 1, a.day)) /
      DAY_MS
  );

  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}
