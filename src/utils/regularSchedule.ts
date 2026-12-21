import type { Game, TeamCode } from "../types/game.types";
import { getTeamGames } from "./gameUtils";

export function regularSchedule(
  official: Game[],
  team: TeamCode,
  today: string
) {
  const allRegular = [
    ...new Map(
      official
        .filter(g => g.seriesType === "REGULAR_SEASON")
        .map(g => [g.gameKey, g])
    ).values()
  ];
  const unique = allRegular.filter(
    g => g.awayTeam === team || g.homeTeam === team
  );
  // getTeamGames recognizes legacy all-zero placeholder days using the entire league.
  const played = getTeamGames(allRegular, team, ["REGULAR_SEASON"]).filter(
    g => g.status !== "cancelled"
  ).length;
  const remaining = Math.max(0, 144 - played);
  const upcoming = unique
    .filter(
      g =>
        !g.status &&
        g.awayScore === null &&
        g.homeScore === null &&
        g.date >= today
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.gameKey.localeCompare(b.gameKey)
    );
  return {
    played,
    remaining,
    upcoming,
    unassigned: Math.max(0, remaining - upcoming.length),
    opening:
      played === 0 && upcoming.length && !unique.some(g => g.date < today)
        ? upcoming[0].date
        : null
  };
}
export type RegularSchedule = ReturnType<typeof regularSchedule>;
