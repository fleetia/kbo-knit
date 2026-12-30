import { RESULT_LABELS } from "../constants/teams";
import type { ScarfRow } from "../types/game.types";

type PrintRun = Pick<ScarfRow, "result" | "color"> & {
  location: "home" | "away" | "mixed";
  first: number;
  last: number;
  startDate: string;
  endDate: string;
};

export function printRuns(
  rows: readonly ScarfRow[],
  checked: Readonly<Record<string, boolean>>,
  remaining: boolean
): PrintRun[] {
  const runs: PrintRun[] = [];
  rows.forEach((row, i) => {
    if (remaining && checked[row.rowKey]) return;
    const number = i + 1;
    const prev = runs.at(-1);
    const color = row.color.toUpperCase();
    if (
      prev &&
      prev.last === i &&
      prev.result === row.result &&
      prev.color === color
    ) {
      const location = row.isHome ? "home" : "away";
      if (prev.location !== location) prev.location = "mixed";
      prev.last = number;
      prev.endDate = row.date;
    } else {
      runs.push({
        location: row.isHome ? "home" : "away",
        first: number,
        last: number,
        startDate: row.date,
        endDate: row.date,
        color,
        result: row.result
      });
    }
  });
  return runs;
}

export function printRunLabel(run: PrintRun, awaySame: boolean): string {
  const prefix = awaySame
    ? ""
    : run.location === "mixed"
      ? "홈·원정 "
      : run.location === "home"
        ? "홈 "
        : "원정 ";
  return prefix + RESULT_LABELS[run.result];
}
