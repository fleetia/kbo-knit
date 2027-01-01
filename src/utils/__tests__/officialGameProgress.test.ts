import { expect, it } from "vitest";
import { DEFAULT_STATE } from "../../constants/defaults";
import type {
  AppState,
  Game,
  ScarfRow,
  TeamCode
} from "../../types/game.types";
import {
  applyOfficialGameMatches as apply,
  matchOfficialGames as match,
  scoreCorrection
} from "../officialGameProgress";
import { buildScarfRows } from "../gameUtils";
import { changeRowLayout, resolveRowProgress } from "../rowProgress";
import { isAppState } from "../../cloud/validation";
const game = (
  gameKey: string,
  homeScore: number | null = 3,
  awayScore: number | null = 2
): Game => ({
  gameKey,
  date: "2026-04-07",
  homeTeam: "HANWHA",
  awayTeam: "LG",
  seriesType: "REGULAR_SEASON",
  homeScore,
  awayScore
});
const custom = game("custom-a"),
  official = game("official-1", 5, 3),
  pair = { custom, official };
const state = (extra: Partial<AppState> = {}): AppState => ({
  ...DEFAULT_STATE,
  season: 2026,
  rowMode: "perScore",
  customGames: [custom],
  ...extra
});
const keys = (id: string, n: number) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [id + "-" + i, true]));
const rows = (g: Game, t: TeamCode = "HANWHA"): ScarfRow[] =>
  buildScarfRows([g], t, {
    home: { win: "", loss: "", cancel: "", draw: "" },
    away: { win: "", loss: "", cancel: "", draw: "" }
  });
it("migrates a complete home game, a partial away game and keeps unrelated checks", () => {
  const from = state({
    checked: { ...keys(custom.gameKey, 3), untouched: true },
    checkedMap: { "2026-LG": keys(custom.gameKey, 1), "2025-KT": { old: true } }
  });
  const next = apply(from, [pair]);
  expect(next.customGames).toEqual([]);
  expect(next.checked).toEqual({
    ...keys(official.gameKey, 5),
    untouched: true
  });
  expect(next.checkedMap?.["2026-LG"]).toEqual(keys(official.gameKey, 1));
  expect(next.checkedMap?.["2025-KT"]).toBe(from.checkedMap?.["2025-KT"]);
  expect(isAppState(next)).toBe(true);
  expect(apply(next, [pair])).toBe(next);
});
it("caps partially knitted rows at the new total; preserves existing official checks", () => {
  const small = game("official-1", 1, 2);
  const next = apply(
    state({ checked: { ...keys(custom.gameKey, 2), ["unrelated-0"]: true } }),
    [{ custom, official: small }]
  );
  expect(next.checked).toEqual({ [small.gameKey]: true, "unrelated-0": true });
  const other = apply(
    state({
      checked: { ...keys(custom.gameKey, 1), [official.gameKey + "-3"]: true }
    }),
    [pair]
  );
  expect(other.checked).toEqual({
    ...keys(official.gameKey, 1),
    [official.gameKey + "-3"]: true
  });
});
it("preserves the original partial progress through a compressed pending layout and reload", () => {
  const changed = changeRowLayout(
    state({
      checked: { ...keys(custom.gameKey, 2), outside: true },
      checkedMap: { "2026-LG": keys(custom.gameKey, 2) }
    }),
    { rowMode: "perGame", rowCount: 1 }
  );
  const next = apply(changed, [pair]);
  expect(resolveRowProgress(next, rows(official)).checked).toEqual({
    [official.gameKey]: true
  });
  const restored = changeRowLayout(JSON.parse(JSON.stringify(next)), {
    rowMode: "perScore"
  });
  expect(resolveRowProgress(restored, rows(official)).checked).toEqual(
    keys(official.gameKey, 2)
  );
  const away = { ...restored, team: "LG" as const, checked: {} };
  expect(resolveRowProgress(away, rows(official, "LG")).checked).toEqual(
    keys(official.gameKey, 3)
  );
  expect(
    restored.pendingRows?.["2026-HANWHA"].some(b => b.keys.includes("outside"))
  ).toBe(true);
});
it("retains hidden cancellation rows until the user shows them", () => {
  const canceled = {
    ...official,
    homeScore: null,
    awayScore: null,
    status: "cancelled" as const
  };
  const next = apply(state({ checked: keys(custom.gameKey, 3) }), [
    { custom, official: canceled }
  ]);
  expect(next.checked).toEqual({});
  expect(isAppState(next)).toBe(true);
  const visible = changeRowLayout(next, { cancelRowCount: 2 });
  expect(resolveRowProgress(visible, rows(canceled)).checked).toEqual(
    keys(canceled.gameKey, 2)
  );
});
it("reserves exact doubleheader scores first, and never reuses yesterday's match on reload", () => {
  const c2 = game("custom-b", 5, 3),
    o2 = game("official-2", 1, 2);
  expect(match([custom, c2], [official, o2])).toEqual([
    { custom: c2, official },
    { custom, official: o2 }
  ]);
  const first = apply(
    state({ customGames: [custom, c2] }),
    match([custom, c2], [official])
  );
  expect(first.customGames).toEqual([custom]);
  expect(
    match(first.customGames, [official], first.claimedOfficialGames)
  ).toEqual([]);
  expect(
    match(first.customGames, [official, o2], first.claimedOfficialGames)
  ).toEqual([{ custom, official: o2 }]);
});
it("does not transfer future/placeholder results, different dates, or manually removed games", () => {
  expect(
    match(
      [custom],
      [
        game("pending", null, null),
        game("placeholder", 0, 0),
        { ...official, seriesType: "PRESEASON", date: "2026-04-08" }
      ]
    )
  ).toEqual([]);
  const postseason = { ...official, seriesType: "POSTSEASON" as const };
  expect(match([custom], [postseason])).toEqual([
    { custom, official: postseason }
  ]);
  const removed = state({
    customGames: [],
    checked: { [custom.gameKey]: true }
  });
  expect(apply(removed, [pair])).toBe(removed);
  expect(scoreCorrection(pair, "HANWHA", state())).toContain("3:2 → 5:3");
  expect(scoreCorrection(pair, "LG", state())).toContain("2:3 → 3:5");
  expect(
    scoreCorrection({ custom, official: game("exact") }, "LG", state())
  ).toBeUndefined();
});

it("only announces a score correction when the current scarf changes", () => {
  const fixed = state({ rowMode: "perGame" });
  expect(scoreCorrection(pair, "HANWHA", fixed)).toBeUndefined();
  const loss = { custom, official: game("loss", 2, 3) };
  expect(scoreCorrection(loss, "HANWHA", fixed)).toBe(
    "공식 결과가 달라요: 3:2 → 2:3"
  );
  expect(
    scoreCorrection(loss, "HANWHA", {
      ...fixed,
      colors: { ...fixed.colors, homeLoss: fixed.colors.homeWin }
    })
  ).toBeUndefined();
});
