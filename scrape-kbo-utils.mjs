export function isCancelledGame(scores, cancellationReason) {
  const reason = cancellationReason.trim();
  return scores.length === 0 && /취소|그라운드\s*사정|^기타$/.test(reason);
}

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

// The official feed has a separate snapshot for every month and series.
// A successfully refreshed scope replaces missing *pending* entries only;
// played results and cancellations are retained unless overwritten by KBO.
export function mergeSnapshots(existing, snapshots) {
  const refreshed = new Set(snapshots.map(s => s.month + "/" + s.series));
  const keys = new Map();
  for (const game of existing) {
    const scope = Number(game.date.slice(5, 7)) + "/" + game.seriesType;
    if (
      refreshed.has(scope) &&
      game.awayScore === null &&
      game.homeScore === null &&
      !game.status
    )
      continue;
    keys.set(game.seriesType + "/" + game.gameKey, game);
  }
  for (const snapshot of snapshots)
    for (const game of snapshot.games)
      keys.set(game.seriesType + "/" + game.gameKey, game);
  return [...keys.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.gameKey.localeCompare(b.gameKey)
  );
}

// A future postseason round names the feeder bracket, not an actual club.
// Ignore only these undecided rows, not other names or malformed results.
export const isPostseasonPlaceholder = name =>
  /^(?:WC|준PO|PO|KS|와일드카드(?:결정전)?|준플레이오프|플레이오프|한국시리즈)\s*승리팀$/i.test(
    name.trim()
  );
