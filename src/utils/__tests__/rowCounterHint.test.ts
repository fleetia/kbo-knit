import { expect, it } from "vitest";
import { rowCounterHint, yarnLegendLabel } from "../rowCounterHint";
const rows = [
  ...Array(2).fill({ gameKey: "apr", color: "#00F" }),
  ...Array(3).fill({ gameKey: "may-game-one", color: "#0000ff" }),
  ...Array(2).fill({ gameKey: "may-game-two", color: "#ff0000" })
];
it("follows expanded game keys rather than color, date or total checked count", () => {
  expect(rowCounterHint(rows, 1)).toEqual({
    position: { current: 2, total: 2 },
    nextColor: null
  });
  expect(rowCounterHint(rows, 3)).toEqual({
    position: { current: 2, total: 3 },
    nextColor: null
  });
  expect(rowCounterHint(rows, 4)).toEqual({
    position: { current: 3, total: 3 },
    nextColor: "#ff0000"
  });
  expect(rowCounterHint(rows, 6)).toEqual({
    position: { current: 2, total: 2 },
    nextColor: null
  });
  expect(rowCounterHint(rows, 7)).toBeUndefined();
  expect(rowCounterHint([], 0)).toBeUndefined();
});
it("uses actual legend labels, combining entries that have the same yarn", () => {
  const legend = [
    { label: "홈 승", color: "#00f" },
    { label: "원정 승", color: "#0000FF" },
    { label: "홈 패", color: "#ff0000" }
  ];
  expect(yarnLegendLabel("#0000ff", legend)).toBe("홈 승 / 원정 승");
  expect(yarnLegendLabel("#f00", legend)).toBe("홈 패");
  expect(yarnLegendLabel("#ffaa00", legend)).toBe("");
});
it("hides singleton positions without suppressing change cues", () => {
  expect(
    rowCounterHint(
      [
        { gameKey: "a", color: "#00f" },
        { gameKey: "b", color: "#f00" }
      ],
      0
    )
  ).toEqual({ position: null, nextColor: "#f00" });
  expect(rowCounterHint([{ gameKey: "a", color: "#00f" }], 0)).toEqual({
    position: null,
    nextColor: null
  });
});
