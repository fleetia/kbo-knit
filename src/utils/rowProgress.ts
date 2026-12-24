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
// Only distinct intervening layouts matter: a partial game becomes complete when it fits.
export function changeRowLayout(
  state: AppState,
  patch: Partial<RowLayout>
): AppState {
  const { rowMode, rowCount, cancelRowCount } = state;
  const source = { rowMode, rowCount, cancelRowCount };
  const target = { ...source, ...patch };
  if (same(source, target)) return state;
  const pendingRows: Record<string, PendingRows[]> = {};
  for (const [id, batches] of Object.entries(state.pendingRows ?? {})) {
    pendingRows[id] = batches.map(b =>
      b.layouts.some(l => same(l, source))
        ? b
        : { ...b, layouts: [...b.layouts, source] }
    );
  }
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
  const checked = { ...state.checked },
    remaining: PendingRows[] = [];
  let consumed = false;
  for (const b of batches) {
    const missing: string[] = [],
      counts = new Map<ScarfRow, number>();
    for (const key of new Set(b.keys)) {
      let r = games.get(key);
      if (!r || repeat(r, b.layouts[0]) !== 1) {
        const suffix = key.match(/^(.*)-(0|[1-9]\d*)$/);
        r = suffix ? games.get(suffix[1]) : undefined;
        if (
          r &&
          suffix &&
          (repeat(r, b.layouts[0]) <= 1 ||
            Number(suffix[2]) >= repeat(r, b.layouts[0]))
        )
          r = undefined;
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
      const full = b.layouts.some(l => {
        const length = repeat(r, l);
        return length > 0 && n >= length;
      });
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
