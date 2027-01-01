import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Game } from "../../types/game.types";
import { useScarfData } from "../useScarfData";

it("keeps preseason, postseason and cancelled rows on the scarf but out of the regular score forecast", () => {
  const game: Game = {
    gameKey: "regular",
    seriesType: "REGULAR_SEASON",
    date: "2026-04-03",
    homeTeam: "HANWHA",
    awayTeam: "LG",
    homeScore: 3,
    awayScore: 1
  };
  const games: Game[] = [
    game,
    { ...game, gameKey: "pre", seriesType: "PRESEASON" },
    { ...game, gameKey: "post", seriesType: "POSTSEASON" },
    {
      ...game,
      gameKey: "cancel",
      status: "cancelled",
      homeScore: null,
      awayScore: null
    }
  ];
  const colors = { win: "a", loss: "b", draw: "c", cancel: "d" };
  const { result } = renderHook(() =>
    useScarfData(
      games,
      "HANWHA",
      ["PRESEASON", "REGULAR_SEASON", "POSTSEASON"],
      { home: colors, away: colors },
      "perScore",
      2,
      3
    )
  );
  expect(result.current.scarfRows).toHaveLength(21);
  expect(result.current.regularPlayedRows).toBe(6);
});
