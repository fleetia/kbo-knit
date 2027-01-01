import { expect, it } from "vitest";
import { DEFAULT_STATE } from "../../constants/defaults";
import type { Game } from "../../types/game.types";
import {
  applyOfficialGameMatches as reconcile,
  matchOfficialGames
} from "../officialGameProgress";

const game = (gameKey: string, homeScore: number): Game => ({
  gameKey,
  homeScore,
  awayScore: 2,
  date: "2026-04-07",
  homeTeam: "HANWHA",
  awayTeam: "LG",
  seriesType: "REGULAR_SEASON"
});
const entered = game("custom-entry", 7),
  earlier = game("official-1", 2),
  later = game("official-2", 7);
const pair = matchOfficialGames([entered], [earlier, later]);
it("moves attendance and row progress together onto only the matching doubleheader game", () => {
  const from = {
    ...DEFAULT_STATE,
    season: 2026,
    customGames: [entered],
    checked: { [entered.gameKey]: true },
    attendedGameKeys: ["unrelated", entered.gameKey, later.gameKey]
  };
  const result = reconcile(from, pair);
  expect(result.customGames).toEqual([]);
  expect(result.attendedGameKeys).toEqual(["unrelated", later.gameKey]);
  expect(result.checked).toEqual({ [later.gameKey]: true });
  expect(reconcile(result, pair)).toBe(result);
});
it("never invents attendance for legacy saves or manually deleted custom games", () => {
  expect(
    reconcile({ ...DEFAULT_STATE, customGames: [entered] }, pair)
  ).not.toHaveProperty("attendedGameKeys");
  const deleted = {
    ...DEFAULT_STATE,
    customGames: [],
    attendedGameKeys: ["unrelated"]
  };
  expect(reconcile(deleted, pair)).toBe(deleted);
});
