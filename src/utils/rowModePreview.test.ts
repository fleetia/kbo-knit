import { expect, it } from "vitest";
import archive from "../../data/2026.json";
import type { Game, ScarfColors, ScarfRow } from "../types/game.types";
import { getTeamGames, buildScarfRows, expandScarfRows } from "./gameUtils";
import {
  previewRowModes,
  formatPreviewTotal,
  rowModePreviewPeriod
} from "./rowModePreview";

const palette = { win: "a", loss: "b", draw: "c", cancel: "d" };
const colors: ScarfColors = { home: palette, away: palette };

it("matches the 2026 Samsung regular-season pattern for all four modes", () => {
  const rows = buildScarfRows(
    getTeamGames(archive.games as Game[], "SAMSUNG", ["REGULAR_SEASON"]),
    "SAMSUNG",
    colors
  );
  expect(previewRowModes(rows, 1, 0).map(x => x.total)).toEqual([
    144, 814, 1013, 554
  ]);
});

it("uses selected series and actual repeats, including cancels, ties and scoreless losses, without changing rows", () => {
  const rows = buildScarfRows(
    getTeamGames(archive.games as Game[], "SAMSUNG", [
      "PRESEASON",
      "POSTSEASON"
    ]),
    "SAMSUNG",
    colors
  );
  const sample: ScarfRow[] = [
    ...rows,
    { ...rows[0], score: "0:5", result: "loss" },
    { ...rows[0], score: "2:2", result: "draw" },
    { ...rows[0], score: "취소", result: "cancel" }
  ];
  const saved = structuredClone(sample);
  for (const count of [1, 3, 10])
    for (const cancel of [0, 2]) {
      for (const { mode, total } of previewRowModes(sample, count, cancel))
        expect(total).toBe(expandScarfRows(sample, mode, count, cancel).length);
    }
  expect(sample).toEqual(saved);
});

it("does not give a numeric estimate before a completed game, even with cancellations", () => {
  const cancel = buildScarfRows(
    getTeamGames(archive.games as Game[], "SAMSUNG", ["REGULAR_SEASON"]).filter(
      g => g.status === "cancelled"
    ),
    "SAMSUNG",
    colors
  );
  expect(cancel.length).toBeGreaterThan(0);
  for (const rows of [[], cancel])
    expect(previewRowModes(rows, 2, 3).every(x => x.total === null)).toBe(true);
});

it("labels only true pre-opening as 개막 후 and distinguishes empty filtered series in an ended season", () => {
  const options = {
    season: 2027,
    today: "2027-01-01",
    games: [] as Game[],
    team: "SAMSUNG" as const,
    venue: "all" as const,
    series: ["POSTSEASON"] as const,
    remainingRegular: 144,
    unpublished: true
  };
  expect(formatPreviewTotal(null, rowModePreviewPeriod(options))).toBe(
    "개막 후 보여요"
  );
  expect(
    formatPreviewTotal(
      null,
      rowModePreviewPeriod({ ...options, season: 2026, unpublished: false })
    )
  ).toBe("고른 경기 중 끝난 경기가 없어요");
  const fixture: Game = {
    gameKey: "opening",
    date: "2027-03-20",
    seriesType: "REGULAR_SEASON",
    homeTeam: "SAMSUNG",
    awayTeam: "KIA",
    homeScore: null,
    awayScore: null
  };
  expect(
    formatPreviewTotal(
      null,
      rowModePreviewPeriod({ ...options, games: [fixture], unpublished: false })
    )
  ).toBe("개막 후 보여요");
  expect(
    formatPreviewTotal(
      null,
      rowModePreviewPeriod({
        ...options,
        today: "2027-10-20",
        games: [{ ...fixture, homeScore: 5, awayScore: 2 }],
        unpublished: false,
        remainingRegular: 0
      })
    )
  ).toBe("고른 경기 중 끝난 경기가 없어요");
});

it("labels ongoing totals by the selected series and venue, not unrelated scheduled games", () => {
  const played: Game = {
    gameKey: "a",
    date: "2027-03-20",
    seriesType: "REGULAR_SEASON",
    homeTeam: "SAMSUNG",
    awayTeam: "KIA",
    homeScore: 1,
    awayScore: 2
  };
  const postseason: Game = {
    ...played,
    gameKey: "b",
    date: "2027-10-20",
    seriesType: "POSTSEASON",
    awayTeam: "SAMSUNG",
    homeTeam: "KIA",
    homeScore: null,
    awayScore: null
  };
  const options = {
    season: 2027,
    today: "2027-10-18",
    games: [played, postseason],
    team: "SAMSUNG" as const,
    venue: "home" as const,
    series: ["POSTSEASON"] as const,
    remainingRegular: 0,
    unpublished: false
  };
  expect(formatPreviewTotal(8, rowModePreviewPeriod(options))).toBe("8단");
  expect(
    formatPreviewTotal(8, rowModePreviewPeriod({ ...options, venue: "away" }))
  ).toBe("지금까지 8단");
  expect(
    formatPreviewTotal(
      8,
      rowModePreviewPeriod({
        ...options,
        series: ["REGULAR_SEASON"],
        remainingRegular: 3
      })
    )
  ).toBe("지금까지 8단");
  expect(
    formatPreviewTotal(
      8,
      rowModePreviewPeriod({
        ...options,
        series: ["PRESEASON"],
        remainingRegular: 3
      })
    )
  ).toBe("8단");
});
