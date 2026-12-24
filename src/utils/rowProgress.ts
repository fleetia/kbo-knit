import type {
  AppState,
  RowLayout,
  PendingRows,
  ScarfRow
} from "../types/game.types";
import { getRowRepeat } from "./gameUtils";

const scope = (state: AppState) => `${state.season}-${state.team}`;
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
    if (missing.length) remaining.push({ ...b, keys: missing });
  }
  if (!consumed) return state;
  const pendingRows = { ...state.pendingRows };
  if (remaining.length) pendingRows[id] = remaining;
  else delete pendingRows[id];
  return { ...state, checked, pendingRows };
}
