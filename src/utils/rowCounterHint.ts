import type { LegendItem } from "./legendUtils";
import type { ScarfRow } from "../types/game.types";

type Row = Pick<ScarfRow, "gameKey" | "color">;

function hex(color: string): string {
  const s = color.trim().toLowerCase();
  return /^#[0-9a-f]{3}$/.test(s)
    ? "#" + [...s.slice(1)].map(c => c + c).join("")
    : s;
}

export function yarnLegendLabel(color: string, legend: readonly LegendItem[]) {
  return legend
    .filter(item => hex(item.color) === hex(color))
    .map(item => item.label)
    .join(" / ");
}

export function rowCounterHint(rows: Row[], index: number) {
  const row = rows[index];
  if (!row) return;
  let first = index,
    end = index + 1;
  while (first > 0 && rows[first - 1].gameKey === row.gameKey) first--;
  while (end < rows.length && rows[end].gameKey === row.gameKey) end++;
  const next = rows[index + 1];
  return {
    position:
      end - first > 1
        ? { current: index - first + 1, total: end - first }
        : null,
    nextColor: next && hex(next.color) !== hex(row.color) ? next.color : null
  };
}
