import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { regularSchedule } from "../../utils/regularSchedule";
import { horizontalRemainder } from "../../utils/horizontalRemainder";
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

it("predicts with only played games and expanded rows from the selected venue", () => {
  const home: Game = {
    gameKey: "home",
    seriesType: "REGULAR_SEASON",
    date: "2027-04-03",
    homeTeam: "HANWHA",
    awayTeam: "LG",
    homeScore: 2,
    awayScore: 1
  };
  const away: Game = {
    ...home,
    gameKey: "away",
    homeTeam: "LG",
    awayTeam: "HANWHA",
    homeScore: 4,
    awayScore: 6
  };
  const games = [
    home,
    away,
    {
      ...home,
      gameKey: "future",
      date: "2027-04-04",
      homeScore: null,
      awayScore: null
    },
    {
      ...away,
      gameKey: "future-away",
      date: "2027-04-05",
      homeScore: null,
      awayScore: null
    },
    {
      ...away,
      gameKey: "future-away2",
      date: "2027-04-06",
      homeScore: null,
      awayScore: null
    }
  ];
  const colors = { win: "a", loss: "b", draw: "c", cancel: "d" };
  for (const [venue, playedRows, remaining, projected] of [
    ["home", 4, 1, 4],
    ["away", 12, 2, 24]
  ] as const) {
    const { result } = renderHook(() =>
      useScarfData(
        games,
        "HANWHA",
        ["REGULAR_SEASON"],
        { home: colors, away: colors },
        "perScore",
        2,
        0,
        venue
      )
    );
    const schedule = regularSchedule(
      games,
      "HANWHA",
      "2027-04-03",
      games,
      venue
    );
    expect(schedule.remaining).toBe(remaining);
    expect(schedule.played).toBe(1);
    expect(schedule.excludedUnassigned).toBe(139);
    expect(result.current.regularPlayedRows).toBe(playedRows);
    expect(
      horizontalRemainder(
        schedule.remaining,
        schedule.played,
        result.current.regularPlayedRows,
        "perScore",
        2
      ).rows
    ).toBe(projected);
  }
});
