import { renderHook, act } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useAppState } from "../useAppState";
import { useCloudState } from "../useCloudState";
import { DEFAULT_STATE } from "../../constants/defaults";
import { resolveRowProgress } from "../../utils/rowProgress";
import { expandScarfRows } from "../../utils/gameUtils";
import type { AppState, ScarfRow } from "../../types/game.types";
import type { CloudSnapshot, CloudStore } from "../../cloud/types";

vi.mock("../useCloudState");
const rows: ScarfRow[] = ["A", "B"].map(key => ({
  gameKey: key,
  rowKey: key,
  color: "",
  result: "win",
  isHome: true,
  date: "2026-04-05",
  opponent: "LG",
  score: "3:2",
  prefix: "H"
}));

function setup(initial: number, extraChecks: Record<string, boolean> = {}) {
  let state: AppState = {
    ...DEFAULT_STATE,
    season: 2026,
    rowCount: 4,
    checked: {
      ...Object.fromEntries(
        Array.from({ length: initial }, (_, i) => [`A-${i}`, true])
      ),
      ...extraChecks
    }
  };
  const snapshot = (): CloudSnapshot => ({
    state,
    account: null,
    status: "guest",
    storageAvailable: true
  });
  const store: CloudStore = {
    getSnapshot: snapshot,
    subscribe: vi.fn(),
    start: vi.fn(),
    edit(update) {
      state = typeof update === "function" ? update(state) : update;
    },
    editAfterRefresh(update) {
      state = update(state);
    },
    refresh: vi.fn(),
    logout: vi.fn()
  };
  vi.mocked(useCloudState).mockImplementation(() => [snapshot(), store]);
  const hook = renderHook(useAppState);
  const count = (n: number) => {
    act(() => hook.result.current[1].setRowCount(n));
    hook.rerender();
  };
  const toggle = (key: string) => {
    const keys = expandScarfRows(
      rows,
      state.rowMode,
      state.rowCount,
      state.cancelRowCount
    ).map(r => r.rowKey);
    const change = hook.result.current[1].toggleChecked(key, keys, true, rows);
    hook.rerender();
    return change;
  };
  const checks = () =>
    Object.keys(resolveRowProgress(state, rows).checked).sort();
  return {
    count,
    toggle,
    checks,
    snapshot,
    edit: store.edit,
    reload: () => {
      state = JSON.parse(JSON.stringify(state));
      hook.rerender();
    }
  };
}

it.each([2, 3])(
  "retains A's actual %i rows after checking B in a shorter layout",
  n => {
    const h = setup(n);
    h.count(2);
    h.toggle("B-0");
    h.reload();
    h.count(4);
    expect(h.checks()).toEqual([
      ...Array.from({ length: n }, (_, i) => `A-${i}`),
      "B-0"
    ]);
  }
);

it("restores hidden rows when undoing an edit to the partial game", () => {
  const h = setup(3);
  h.count(2);
  const change = h.toggle("A-1");
  expect(h.checks()).toEqual(["A-0"]);
  expect(change?.restore()).toBe(true);
  h.count(4);
  expect(h.checks()).toEqual(["A-0", "A-1", "A-2"]);
});

it("keeps filtered or missing games pending and preserves unrelated sync edits on undo", () => {
  const h = setup(3, { "C-0": true });
  h.count(2);
  const change = h.toggle("A-1");
  h.edit(state => ({ ...state, checked: { ...state.checked, "B-0": true } }));
  expect(change?.restore()).toBe(true);
  h.count(4);
  const third = { ...rows[0], gameKey: "C", rowKey: "C" };
  const state = h.snapshot().state;
  expect(resolveRowProgress(state, [...rows, third]).checked).toEqual({
    "A-0": true,
    "A-1": true,
    "A-2": true,
    "B-0": true,
    "C-0": true
  });
});

it("refuses undo over newer synchronized progress for an affected game", () => {
  const h = setup(3);
  h.count(2);
  const change = h.toggle("A-1");
  h.edit(state => ({
    ...state,
    checked: {},
    pendingRows: {
      [`${state.season}-${state.team}`]: [
        {
          keys: ["A-0"],
          layouts: [{ rowCount: 4, rowMode: "perGame", cancelRowCount: 0 }]
        }
      ]
    }
  }));
  expect(change?.restore()).toBe(false);
  h.count(4);
  expect(h.checks()).toEqual(["A-0"]);
});

it("will not restore an unchecked custom row after the official game replaces it", () => {
  const h = setup(0, { "A-0": true });
  h.edit(s => ({
    ...s,
    customGames: [
      {
        gameKey: "A",
        date: "2026-04-05",
        homeTeam: "HANWHA",
        awayTeam: "LG",
        seriesType: "REGULAR_SEASON",
        homeScore: 3,
        awayScore: 2
      }
    ]
  }));
  const change = h.toggle("A-0");
  h.edit(s => ({ ...s, customGames: [] }));
  expect(change?.restore()).toBe(false);
  expect(h.snapshot().state.checked).toEqual({});
});

it("unchecks and restores a migrated official row while cloud saving is deferred", () => {
  const h = setup(0, { "custom-A": true });
  const custom = {
    gameKey: "custom-A",
    date: "2026-04-05",
    homeTeam: "HANWHA",
    awayTeam: "LG",
    seriesType: "REGULAR_SEASON",
    homeScore: 3,
    awayScore: 2
  } as const;
  const official = { ...custom, gameKey: "A" };
  h.edit(s => ({ ...s, team: "HANWHA", rowCount: 1, customGames: [custom] }));
  const hook = renderHook(useAppState);
  const change = hook.result.current[1].toggleChecked(
    "A",
    ["A", "B"],
    true,
    rows,
    [{ custom, official }]
  );
  expect(h.checks()).toEqual([]);
  expect(change?.checked).toBe(false);
  expect(change?.restore()).toBe(true);
  expect(h.checks()).toEqual(["A"]);
  expect(h.snapshot().state.customGames).toEqual([]);
});
