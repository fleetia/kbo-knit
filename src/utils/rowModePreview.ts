import type { RowMode, ScarfRow } from "../types/game.types";
import { expandScarfRows } from "./gameUtils";

export const rowModes: readonly RowMode[] = [
  "perGame",
  "perScore",
  "perOpScore",
  "perDiff"
];

export function previewRowModes(
  rows: ScarfRow[],
  count: number,
  cancelCount: number
) {
  const hasResult = rows.some(row => row.result !== "cancel");
  return rowModes.map(mode => ({
    mode,
    total: hasResult
      ? expandScarfRows(rows, mode, count, cancelCount).length
      : null
  }));
}
