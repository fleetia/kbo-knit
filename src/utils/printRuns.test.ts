import { expect, it } from "vitest";
import type { ScarfRow } from "../types/game.types";
import { printRuns } from "./printRuns";
const rows: ScarfRow[] = Array.from({ length: 5 }, (_, i) => ({
  gameKey: String(i),
  rowKey: String(i),
  color: i === 0 ? "#aabbcc" : "#AABBCC",
  date: "2026-04-0" + (i + 1),
  result: i === 4 ? "loss" : "win",
  isHome: false,
  prefix: "A",
  opponent: "LG",
  score: "4:3"
}));
it("색과 결과가 모두 같은 연속 단만 묶고 경기 날짜 범위를 유지한다", () => {
  const runs = printRuns(rows, {}, false);
  expect(runs.map(r => [r.first, r.last, r.result])).toEqual([
    [1, 4, "win"],
    [5, 5, "loss"]
  ]);
  expect(runs[0]).toMatchObject({
    startDate: rows[0].date,
    endDate: rows[3].date
  });
});
it("체크를 건너뛰고 원래 번호와 빈 구간을 보존한다", () => {
  const checked = Object.freeze({ "1": true });
  expect(printRuns(rows, checked, true).map(r => [r.first, r.last])).toEqual([
    [1, 1],
    [3, 4],
    [5, 5]
  ]);
  expect(printRuns([], {}, true)).toEqual([]);
  expect(
    printRuns(rows, Object.fromEntries(rows.map(r => [r.rowKey, true])), true)
  ).toEqual([]);
});
