import type { ScarfRow } from "../types/game.types";

export type RecordLine = { win: number; draw: number; loss: number };
export type Streak = {
  count: number;
  from: number;
  to: number;
  start: string;
  end: string;
};
const empty = (): RecordLine => ({ win: 0, draw: 0, loss: 0 });

// Input is the selected team's, selected series' chronological pattern. Row
// bounds refer to this exact pattern (including visible cancellation rows).
export function seasonRecap(rows: readonly ScarfRow[]) {
  const home = empty(),
    away = empty();
  const opponents = new Map<string, RecordLine>();
  const best: Record<"win" | "loss", Streak | null> = { win: null, loss: null };
  let current: (Streak & { result: "win" | "loss" }) | null = null;
  let biggest: {
    margin: number;
    date: string;
    score: string;
    opponent: string;
  } | null = null;
  for (let i = 0; i < rows.length;) {
    const from = i + 1,
      row = rows[i++];
    while (i < rows.length && rows[i].gameKey === row.gameKey) i++;
    const { result, date, opponent } = row;
    if (result === "cancel") continue;
    (row.isHome ? home : away)[result]++;
    const record = opponents.get(opponent) ?? empty();
    record[result]++;
    opponents.set(opponent, record);
    if (result === "draw") continue;
    if (!current || current.result !== result) {
      current = { result, count: 0, from, to: i, start: date, end: date };
    }
    current.count++;
    current.to = i;
    current.end = date;
    // First chronological occurrence wins ties.
    if (!best[result] || current.count > best[result].count)
      best[result] = { ...current };
    if (result === "win") {
      const [my, their] = row.score.split(":").map(Number);
      const margin = my - their;
      if (!biggest || margin > biggest.margin)
        biggest = { margin, date, score: row.score, opponent };
    }
  }
  return {
    home,
    away,
    opponents: [...opponents].sort(([a], [b]) => a.localeCompare(b, "ko")),
    best,
    biggest
  };
}
