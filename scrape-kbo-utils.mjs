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
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "numeric"
  }).formatToParts(now);
  const value = type => Number(parts.find(part => part.type === type).value);
  const month = value("month");
  return {
    season: season ?? value("year"),
    months: all
      ? Array.from({ length: 8 }, (_, i) => i + 3)
      : next && month < 12
        ? [month, month + 1]
        : [month]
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
