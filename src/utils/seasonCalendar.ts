import type { Game } from "../types/game.types";

const seoulCalendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});

export function koreaDate(now = new Date()) {
  const parts = seoulCalendar.formatToParts(now);
  return ["year", "month", "day"]
    .map(k => parts.find(p => p.type === k)!.value)
    .join("-");
}

export function defaultSeason(now = new Date()) {
  const date = koreaDate(now);
  return Number(date.slice(0, 4)) - Number(date.slice(5, 7) < "03");
}

// A missing file is expected before March, but not a substitute for a
// network error or for an unavailable archive.
export function expectedMissingSeason(season: number, now = new Date()) {
  const today = koreaDate(now);
  return season === Number(today.slice(0, 4)) && today.slice(5, 7) < "03";
}

export function seasonNotStarted(
  season: number,
  games: Game[],
  now = new Date()
) {
  const today = koreaDate(now);
  if (season < Number(today.slice(0, 4))) return false;
  return (
    games.length === 0 ||
    games.every(
      g =>
        g.date >= today &&
        g.status !== "cancelled" &&
        g.homeScore === null &&
        g.awayScore === null
    )
  );
}
