import { expect, it } from "vitest";
import archive from "../../data/2026.json";
import type { Game, ScarfColors, ScarfRow } from "../types/game.types";
import { getTeamGames, buildScarfRows, expandScarfRows } from "./gameUtils";
import { previewRowModes } from "./rowModePreview";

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
