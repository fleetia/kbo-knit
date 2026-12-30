import { expect, it } from "vitest";
import { DEFAULT_STATE } from "../constants/defaults";
import { deltaE, yarnFeedback, WARNING_DELTA } from "./yarnColors";
it("matches published CIEDE2000 reference pairs including hue wrap", () => {
  expect(deltaE([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(
    2.0425,
    4
  );
  expect(deltaE([50, 2.49, -0.001], [50, -2.49, 0.0011])).toBeCloseTo(
    7.2195,
    4
  );
});
it("warns only about active different meanings, even for identical colors", () => {
  const colors = {
    ...DEFAULT_STATE.colors,
    awayWin: "#FF6600",
    awayLoss: "#FF6600",
    homeCancel: "#FF6600"
  };
  const find = (same: boolean, rows: number) =>
    yarnFeedback(colors, same, rows).pairs.map(x => x.left + ":" + x.right);
  expect(find(true, 0)).toEqual([]);
  expect(find(false, 0)).toContain("homeWin:awayLoss");
  expect(find(false, 0)).not.toContain("homeWin:awayWin");
  expect(find(true, 1)).toContain("homeWin:homeCancel");
  const choices = yarnFeedback(colors, false, 1).suggest("awayLoss");
  expect(choices.length).toBeGreaterThanOrEqual(2);
  for (const hex of choices)
    expect(
      yarnFeedback({ ...colors, awayLoss: hex }, false, 1).pairs.some(
        x =>
          (x.left === "awayLoss" || x.right === "awayLoss") &&
          x.distance < WARNING_DELTA
      )
    ).toBe(false);
  expect(colors.awayLoss).toBe("#FF6600");
});
