export function isCancelledGame(scores, cancellationReason) {
  const reason = cancellationReason.trim();
  return scores.length === 0 && reason !== "" && reason !== "-";
}

// A future postseason round names the feeder bracket, not an actual club.
// Ignore only these undecided rows, not other names or malformed results.
export const isPostseasonPlaceholder = name =>
  /^(?:WC|준PO|PO|KS|와일드카드(?:결정전)?|준플레이오프|플레이오프|한국시리즈)\s*승리팀$/i.test(
    name.trim()
  );

export function parseOptions(args, now = new Date()) {
  let season,
    all = false,
    next = false;
  for (const arg of args) {
    if (arg === "--all" && !all && !next) all = true;
    else if (arg === "--next-month" && !next && !all) next = true;
    else if (/^20\d{2}$/.test(arg) && !season) season = Number(arg);
    else
      throw new Error("Usage: node scrape-kbo.mjs [YYYY] [--all|--next-month]");
  }
  const seoulCalendar = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "numeric"
  });
  const calendarMonth = date => {
    const parts = seoulCalendar.formatToParts(date);
    const value = type => Number(parts.find(part => part.type === type).value);
    return { year: value("year"), month: value("month") };
  };
  const today = calendarMonth(now);
  const yesterday = calendarMonth(
    new Date(now.getTime() - 24 * 60 * 60 * 1000)
  );
  const targetSeason = season ?? today.year;
  const months = new Set();
  if (yesterday.year === today.year) months.add(yesterday.month);
  months.add(today.month);
  if (next && today.month < 12) months.add(today.month + 1);
  return {
    season: targetSeason,
    months: all ? Array.from({ length: 9 }, (_, i) => i + 3) : [...months]
  };
}
