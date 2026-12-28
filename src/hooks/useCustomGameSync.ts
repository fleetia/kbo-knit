import { useEffect, useMemo, useState } from "react";
import type { AppState, Game } from "../types/game.types";
import {
  applyOfficialGameMatches,
  matchOfficialGames,
  type OfficialGameMatch
} from "../utils/officialGameProgress";

export function useCustomGameSync(
  games: Game[],
  state: AppState,
  reconcile: (matches: OfficialGameMatch[]) => string[],
  owner: string | undefined
) {
  const [notice, setNotice] = useState<{
    owner: string | undefined;
    season: number;
    messages: string[];
  }>();
  const { season, customGames, claimedOfficialGames: claimed } = state;
  const seasonCustom = useMemo(
    () => customGames.filter(g => g.date.startsWith(season + "-")),
    [customGames, season]
  );
  const matches = useMemo(
    () => matchOfficialGames(seasonCustom, games, claimed),
    [games, seasonCustom, claimed]
  );

  // A projection keeps both the rows and their checkmarks consistent while the
  // cloud store is loading, offline, or waiting for a write. Never stamp it here.
  const displayState = useMemo(
    () => (matches.length ? applyOfficialGameMatches(state, matches) : state),
    [state, matches]
  );

  useEffect(() => {
    if (!matches.length) return;
    const messages = reconcile(matches);
    if (messages.length) {
      // Store only the notice resulting from a successful synchronous store edit.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotice({ owner, season, messages });
    }
  }, [matches, reconcile, owner, season]);

  const allGames = useMemo(() => {
    const matched = new Set(matches.map(m => m.custom.gameKey));
    const remaining = seasonCustom.filter(g => !matched.has(g.gameKey));
    return remaining.length ? [...games, ...remaining] : games;
  }, [games, seasonCustom, matches]);
  return {
    allGames,
    matches,
    displayState,
    messages:
      notice && notice.owner === owner && notice.season === season
        ? notice.messages
        : [],
    dismiss: () => setNotice(undefined)
  };
}
