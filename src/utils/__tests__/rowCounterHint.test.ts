import { expect, it } from "vitest";
import { rowCounterHint, yarnColorName } from "../rowCounterHint";
const rows = [
  ...Array(2).fill({ gameKey: "apr", color: "#00F" }),
  ...Array(3).fill({ gameKey: "may-game-one", color: "#0000ff" }),
  ...Array(2).fill({ gameKey: "may-game-two", color: "#ff0000" })
];
it("follows expanded game keys rather than color, date or total checked count", () => {
  expect(rowCounterHint(rows, 1)).toEqual({
    position: 2,
    total: 2,
    nextColor: null
  });
  expect(rowCounterHint(rows, 3)).toEqual({
    position: 2,
    total: 3,
    nextColor: null
  });
  expect(rowCounterHint(rows, 4)).toEqual({
    position: 3,
    total: 3,
    nextColor: "#ff0000"
  });
  expect(rowCounterHint(rows, 6)).toEqual({
    position: 2,
    total: 2,
    nextColor: null
  });
  expect(rowCounterHint(rows, 7)).toBeUndefined();
  expect(rowCounterHint([], 0)).toBeUndefined();
});
it("provides a readable hue without replacing the stored color", () => {
  expect(yarnColorName("#F60")).toBe("주황색");
  expect(yarnColorName("#222222")).toBe("회색");
  expect(yarnColorName("#000000")).toBe("검정색");
});
