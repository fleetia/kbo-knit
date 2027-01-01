import type { Game, TeamCode, Venue } from "../types/game.types";
import { getMatchupKey, getTeamGames } from "./gameUtils";

import { matchesVenue } from "./venue";

const uniqueRegular = (games: Game[]) => [
  ...new Map(
    games
      .filter(g => g.seriesType === "REGULAR_SEASON")
      .map(g => [g.gameKey, g])
  ).values()
];

export function regularSchedule(
  official: Game[],
  team: TeamCode,
  today: string,
  allGames: Game[] = official,
  venue: Venue = "all"
) {
  const allRegular = uniqueRegular(official);
  const unique = allRegular.filter(
    g => g.awayTeam === team || g.homeTeam === team
  );
  const officialKeys = new Set(allRegular.map(g => g.gameKey));
  // getTeamGames recognizes legacy all-zero placeholder days using the entire league.
  const playedGames = getTeamGames(uniqueRegular(allGames), team, [
    "REGULAR_SEASON"
  ]).filter(g => g.status !== "cancelled");
  // Consume one fixture per manual result. A same-date doubleheader can still
  // have another unaffected game, even though it shares the matchup key.
  const manualCounts = new Map<string, number>();
  for (const game of playedGames) {
    if (officialKeys.has(game.gameKey)) continue;
    const key = getMatchupKey(game);
    manualCounts.set(key, (manualCounts.get(key) ?? 0) + 1);
  }
  const scheduled = unique
    .filter(g => !g.status && g.awayScore === null && g.homeScore === null)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.gameKey.localeCompare(b.gameKey)
    )
    .filter(g => {
      const key = getMatchupKey(g);
      const count = manualCounts.get(key) ?? 0;
      if (!count) return true;
      manualCounts.set(key, count - 1);
      return false;
    });
  const played = playedGames.filter(g => matchesVenue(g, team, venue)).length;
  const unassigned = Math.max(0, 144 - playedGames.length - scheduled.length);
  const selected = scheduled.filter(g => matchesVenue(g, team, venue));
  const remaining =
    venue === "all" ? Math.max(0, 144 - played) : selected.length;
  const awaitingResults = selected.filter(g => g.date < today);
  const upcoming = selected.filter(g => g.date >= today);
  return {
    venue,
    played,
    remaining,
    upcoming,
    awaitingResults,
    unassigned: venue === "all" ? unassigned : 0,
    ...(venue !== "all" &&
      unassigned > 0 && { excludedUnassigned: unassigned }),
    opening:
      played === 0 && !awaitingResults.length && upcoming.length
        ? upcoming[0].date
        : null
  };
}
export type RegularSchedule = ReturnType<typeof regularSchedule>;
