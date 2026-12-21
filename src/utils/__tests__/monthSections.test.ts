import { expect, it } from "vitest";
import { monthSections } from "../monthSections";

it("counts expanded rows and separates games in a doubleheader", () => {
  const rows = [
    ...Array(2).fill({ date: "2026-04-30", gameKey: "april" }),
    ...Array(3).fill({ date: "2026-05-01", gameKey: "first" }),
    ...Array(2).fill({ date: "2026-05-01", gameKey: "second" })
  ];
  expect(monthSections(rows)).toEqual([
    { label: "4월", start: 0, gameCount: 1, rowCount: 2 },
    { label: "5월", start: 2, gameCount: 2, rowCount: 5 }
  ]);
  expect(monthSections([])).toEqual([]);
});
