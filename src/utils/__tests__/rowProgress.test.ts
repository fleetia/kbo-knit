import { describe, it, expect } from "vitest";
import { DEFAULT_STATE } from "../../constants/defaults";
import { isAppState } from "../../cloud/validation";
import type { AppState, ScarfRow } from "../../types/game.types";
import {
  changeRowLayout as change,
  resolveRowProgress as resolve
} from "../rowProgress";
const initial: AppState = {
  ...DEFAULT_STATE,
  season: 2026,
  checked: { "game-1": true }
};
const row: ScarfRow = {
  gameKey: "game-1",
  rowKey: "game-1",
  color: "",
  result: "win",
  isHome: true,
  date: "2026-07-02",
  opponent: "LG",
  score: "3:2",
  prefix: "H"
};
const rows = [row];
describe("game-based progress across layouts", () => {
  it("preserves complete games through 1 → 3 → 1 and score modes", () => {
    const a = resolve(change(initial, { rowCount: 3 }), rows);
    expect(Object.keys(a.checked)).toEqual([
      "game-1-0",
      "game-1-1",
      "game-1-2"
    ]);
    expect(resolve(change(a, { rowCount: 1 }), rows).checked).toEqual(
      initial.checked
    );
    expect(
      Object.keys(
        resolve(change(initial, { rowMode: "perScore" }), rows).checked
      )
    ).toHaveLength(3);
  });
  it("compacts partial progress without filling the game, and caps it on shrink", () => {
    const partial = {
      ...initial,
      rowCount: 4,
      checked: { "game-1-0": true, "game-1-2": true }
    };
    expect(resolve(change(partial, { rowCount: 3 }), rows).checked).toEqual({
      "game-1-0": true,
      "game-1-1": true
    });
    expect(
      Object.keys(
        resolve(change(change(partial, { rowCount: 2 }), { rowCount: 5 }), rows)
          .checked
      )
    ).toHaveLength(2);
  });
  it("does not promote partial games when an intermediate layout temporarily fits", () => {
    const partial = {
      ...initial,
      rowCount: 4,
      checked: { "game-1-0": true, "game-1-1": true }
    };
    const narrowed = change(partial, { rowCount: 2 });
    for (const target of [4, 5]) {
      expect(
        resolve(change(narrowed, { rowCount: target }), rows).checked
      ).toEqual(partial.checked);
    }
  });
  it("recovers stale legacy row keys only when they exactly match a new row", () => {
    const stale = {
      ...initial,
      checked: { "game-1-2": true, "game-1-8": true }
    };
    const restored = resolve(change(stale, { rowCount: 3 }), rows);
    expect(restored.checked).toEqual({ "game-1-2": true });
    expect(restored.pendingRows?.["2026-HANWHA"][0].keys).toEqual(["game-1-8"]);
  });
  it("survives cancelled game rows being hidden and shown", () => {
    const cancel: ScarfRow = { ...row, result: "cancel" };
    const hide = resolve(
      change({ ...initial, cancelRowCount: 1 }, { cancelRowCount: 0 }),
      [cancel]
    );
    expect(hide.checked).toEqual({});
    expect(
      Object.keys(
        resolve(change(hide, { cancelRowCount: 2 }), [cancel]).checked
      )
    ).toHaveLength(2);
  });
  it("round-trips dormant scopes; wrong-season and missing games consume nothing", () => {
    const s = change(
      {
        ...initial,
        checkedMap: {
          "2025-LG": { "game-1": true },
          "2026-HANWHA": { stale: true }
        }
      },
      { rowCount: 3 }
    );
    expect(isAppState(s)).toBe(true);
    const other: AppState = {
      ...JSON.parse(JSON.stringify(s)),
      team: "LG",
      season: 2025
    };
    expect(resolve(other, rows)).toBe(other);
    expect(resolve(other, [])).toBe(other);
    const t = resolve(other, [{ ...row, date: "2025-08-01" }]);
    expect(Object.keys(t.checked)).toHaveLength(3);
    expect(t.pendingRows?.["2026-HANWHA"][0].keys).toEqual(["game-1"]);
    expect(
      isAppState({ ...t, pendingRows: { x: [{ keys: [], layouts: [] }] } })
    ).toBe(false);
  });
  it("retains filtered games until available and does not resurrect materialized checks", () => {
    const s = change(
      { ...initial, checked: { "game-1": true, other: true } },
      { rowCount: 2 }
    );
    const t = resolve(s, rows);
    const edited = { ...t, checked: {} };
    expect(resolve(edited, rows).checked).toEqual({});
    expect(resolve(edited, [{ ...row, gameKey: "other" }]).checked).toEqual({
      "other-0": true,
      "other-1": true
    });
  });
});
