import type {
  AppState,
  RowLayout,
  PendingRows,
  ScarfRow
} from "../types/game.types";
import { expandScarfRows, getRowRepeat } from "./gameUtils";

import { progressKey as scope } from "./venue";
const same = (a: RowLayout, b: RowLayout) =>
  a.rowMode === b.rowMode &&
  a.rowCount === b.rowCount &&
  a.cancelRowCount === b.cancelRowCount;
const repeat = (r: ScarfRow, l: RowLayout) =>
  getRowRepeat(r, l.rowMode, l.rowCount, l.cancelRowCount);

// Keep the original row encoding until the matching season's game data is available.
export function changeRowLayout(
  state: AppState,
  patch: Partial<RowLayout>
): AppState {
  const { rowMode, rowCount, cancelRowCount } = state;
  const source = { rowMode, rowCount, cancelRowCount };
  const target = { ...source, ...patch };
  if (same(source, target)) return state;
  const pendingRows = Object.fromEntries(
    Object.entries(state.pendingRows ?? {}).map(([id, batches]) => [
      id,
      [...batches]
    ])
  );
  for (const [id, checks] of Object.entries({
    ...state.checkedMap,
    [scope(state)]: state.checked
  })) {
    const keys = Object.keys(checks).filter(k => checks[k]);
    if (keys.length) (pendingRows[id] ??= []).push({ keys, layouts: [source] });
  }
  return { ...state, ...target, checked: {}, checkedMap: {}, pendingRows };
}

export function resolveRowProgress(
  state: AppState,
  rows: ScarfRow[]
): AppState {
  return materializeRows(state, rows);
}

function materializeRows(
  state: AppState,
  rows: ScarfRow[],
  consumedBatches?: PendingRows[]
): AppState {
  const id = scope(state),
    batches = state.pendingRows?.[id];
  if (!batches?.length || !rows.length) return state;
  const games = new Map(
    rows
      .filter(r => r.date.startsWith(state.season + "-"))
      .map(r => [r.gameKey, r])
  );
  const matches = (key: string, layout: RowLayout) => {
    const exact = games.get(key);
    if (exact && repeat(exact, layout) === 1) return exact;
    const suffix = key.match(/^(.*)-(0|[1-9]\d*)$/);
    const game = suffix ? games.get(suffix[1]) : undefined;
    if (!game || !suffix) return undefined;
    const count = repeat(game, layout);
    return count > 1 && Number(suffix[2]) < count ? game : undefined;
  };
  const checked = { ...state.checked },
    remaining: PendingRows[] = [];
  let consumed = false;
  for (const b of batches) {
    const missing: string[] = [],
      counts = new Map<ScarfRow, number>();
    for (const key of new Set(b.keys)) {
      const r = matches(key, b.layouts[0]);
      if (!r && matches(key, state)) {
        checked[key] = true;
        consumed = true;
        continue;
      }
      if (!r || repeat(r, state) === 0) {
        missing.push(key);
        continue;
      }
      counts.set(r, (counts.get(r) ?? 0) + 1);
      consumed = true;
    }
    for (const [r, n] of counts) {
      const total = repeat(r, state);
      const full = n === repeat(r, b.layouts[0]);
      for (let i = 0; i < (full ? total : Math.min(n, total)); i++)
        checked[total === 1 ? r.gameKey : `${r.gameKey}-${i}`] = true;
    }
    if (consumedBatches && missing.length < b.keys.length) {
      const deferred = new Set(missing);
      consumedBatches.push({
        ...b,
        keys: b.keys.filter(key => !deferred.has(key))
      });
    }
    if (missing.length) remaining.push({ ...b, keys: missing });
  }
  if (!consumed) return state;
  const pendingRows = { ...state.pendingRows };
  if (remaining.length) pendingRows[id] = remaining;
  else delete pendingRows[id];
  return { ...state, checked, pendingRows };
}

// Materialize only games whose visible checks actually change. A shorter
// layout may display a partial game as full without it having been completed.
export function editVisibleRows(
  raw: AppState,
  rows: ScarfRow[],
  keys: string[],
  mark: boolean
) {
  const changedKeys = new Set(keys);
  const findAffectedRows = () =>
    rows.filter(row =>
      expandScarfRows(
        [row],
        raw.rowMode,
        raw.rowCount,
        raw.cancelRowCount
      ).some(r => changedKeys.has(r.rowKey))
    );
  const affectedRows = raw.pendingRows?.[scope(raw)]?.length
    ? findAffectedRows()
    : undefined;
  const consumed: PendingRows[] = [];
  const materialized = affectedRows
    ? materializeRows(raw, affectedRows, consumed)
    : raw;
  const checked = { ...materialized.checked };
  for (const key of changedKeys) {
    if (mark) checked[key] = true;
    else delete checked[key];
  }
  const next = { ...materialized, checked };
  const guardedKeys = new Set(changedKeys);
  if (consumed.length) {
    for (const row of expandScarfRows(
      affectedRows ?? [],
      raw.rowMode,
      raw.rowCount,
      raw.cancelRowCount
    ))
      guardedKeys.add(row.rowKey);
  }

  function undo(current: AppState): AppState {
    // A concurrent edit in another game is fine. Never reapply old source
    // rows over newer sync data for the games this edit materialized.
    if (
      scope(current) !== scope(raw) ||
      [...guardedKeys].some(key => current.checked[key] !== checked[key]) ||
      (current.pendingRows?.[scope(current)]?.length &&
        resolveRowProgress(current, affectedRows ?? findAffectedRows()) !==
          current)
    )
      return current;
    const restored = { ...current.checked };
    for (const key of guardedKeys) {
      if (Object.hasOwn(raw.checked, key)) restored[key] = raw.checked[key];
      else delete restored[key];
    }
    if (!consumed.length) return { ...current, checked: restored };
    const id = scope(current);
    return {
      ...current,
      checked: restored,
      pendingRows: {
        ...current.pendingRows,
        [id]: [...(current.pendingRows?.[id] ?? []), ...consumed]
      }
    };
  }
  return { next, undo };
}
