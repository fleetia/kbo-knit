import type { ScarfRow } from "../types/game.types";

type Row = Pick<ScarfRow, "gameKey" | "date">;

export function monthSections(rows: readonly Row[]) {
  const months: {
    label: string;
    start: number;
    rowCount: number;
    gameCount: number;
  }[] = [];
  let currentKey = "";
  let games = new Set<string>();

  rows.forEach((row, index) => {
    const key = row.date.slice(0, 7);
    if (key !== currentKey || index === 0) {
      currentKey = key;
      games = new Set<string>();
      months.push({
        label: `${Number(key.slice(5))}월`,
        start: index,
        rowCount: 0,
        gameCount: 0
      });
    }
    const section = months[months.length - 1];
    games.add(row.gameKey);
    section.rowCount++;
    section.gameCount = games.size;
  });

  return months;
}
