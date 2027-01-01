import { describe, expect, it } from "vitest";
import { DEFAULT_STATE } from "../constants/defaults";
import {
  applyPalette,
  paletteOf,
  paletteUrl,
  readPaletteLink
} from "./paletteLink";
import { scarfColorsOf } from "./scarfColors";
import { resolveRowProgress } from "./rowProgress";
import { buildScarfRows } from "./gameUtils";
import type { Game, AppState } from "../types/game.types";
const href = "https://example.org/knit/?account=guest#other";
const palette = paletteOf(DEFAULT_STATE);
const encoded = (value: unknown) =>
  "#palette=v1." + encodeURIComponent(JSON.stringify(value));
describe("palette links", () => {
  it("round trips the allowlist without private fields, extra color metadata or a query string", () => {
    const state = {
      ...DEFAULT_STATE,
      colors: { ...DEFAULT_STATE.colors, account: "private" },
      checked: { secret: true },
      attended: { secret: true },
      nickname: "secret",
      customGames: [{ gameKey: "secret" }]
    };
    const url = new URL(paletteUrl(state, href));
    expect(url.pathname).toBe("/knit/");
    expect(url.search).toBe("");
    expect(decodeURIComponent(url.hash)).not.toMatch(
      /secret|private|account|customGames|checked|attended|nickname/
    );
    expect(readPaletteLink(url.hash)).toEqual({ kind: "preview", palette });
  });
  it.each([
    { ...palette, season: 1982 },
    { ...palette, season: 9999 },
    { ...palette, colors: { ...palette.colors, foo: "bad" } },
    { ...palette, colors: { ...palette.colors, homeWin: "garbage" } },
    { ...palette, rowMode: ["perGame"] },
    { ...palette, rowCount: 0 },
    { ...palette, rowCount: 11 },
    { ...palette, cancelRowCount: -1 },
    { ...palette, team: "BAD" },
    { ...palette, series: ["PRESEASON", "PRESEASON"] },
    { ...palette, series: [] },
    { ...palette, checked: { evil: true } }
  ])("rejects malformed or additional fields", p => {
    expect(readPaletteLink(encoded(p))).toEqual({ kind: "invalid" });
  });
  it("leaves unrelated fragments alone and rejects oversized or unknown versions", () => {
    expect(readPaletteLink("#settings")).toEqual({ kind: "none" });
    for (const value of [
      "#palette=v1.%",
      "#palette=v2.x",
      encoded("x".repeat(3000))
    ])
      expect(readPaletteLink(value).kind).toBe("invalid");
  });
  it("preserves active, destination and other scopes with #25 migration, plus unrelated state", () => {
    const g: Game = {
      gameKey: "shared-game",
      date: "2026-04-07",
      homeTeam: "HANWHA",
      awayTeam: "LG",
      seriesType: "REGULAR_SEASON",
      homeScore: 2,
      awayScore: 1
    };
    const state: AppState = {
      ...DEFAULT_STATE,
      season: 2026,
      team: "HANWHA",
      checked: { [g.gameKey]: true },
      checkedMap: {
        "2026-LG": { [g.gameKey]: true },
        "2025-KT": { older: true }
      },
      customGames: [g],
      checkTiming: "end"
    };
    const next = applyPalette(state, {
      ...palette,
      season: 2026,
      team: "LG",
      rowCount: 3
    });
    const rows = buildScarfRows([g], "LG", scarfColorsOf(next));
    expect(Object.keys(resolveRowProgress(next, rows).checked)).toEqual([
      "shared-game-0",
      "shared-game-1",
      "shared-game-2"
    ]);
    expect(next.pendingRows?.["2026-HANWHA"]?.[0].keys).toEqual([g.gameKey]);
    expect(next.pendingRows?.["2025-KT"]?.[0].keys).toEqual(["older"]);
    expect(next.customGames).toBe(state.customGames);
    expect(next.checkTiming).toBe("end");
    const onlyTeam = applyPalette(state, {
      ...palette,
      season: 2026,
      team: "LG"
    });
    expect(onlyTeam.checked).toEqual(state.checkedMap?.["2026-LG"]);
    expect(onlyTeam.checkedMap?.["2026-HANWHA"]).toEqual(state.checked);
  });
});

it("archives the outgoing palette if team color settings are present", () => {
  const inactive = { ...palette.colors, homeWin: "#112233" };
  const custom = { ...palette.colors, homeWin: "#ABCDEF" };
  const state = {
    ...DEFAULT_STATE,
    team: "HANWHA" as const,
    colors: custom,
    teamPalettes: { LG: inactive, KT: inactive }
  };
  const next = applyPalette(state, {
    ...palette,
    team: "LG"
  }) as typeof DEFAULT_STATE & { teamPalettes?: object };
  expect(next.teamPalettes).toEqual({ HANWHA: custom, KT: inactive });
  expect(next.colors).toEqual(palette.colors);
});
