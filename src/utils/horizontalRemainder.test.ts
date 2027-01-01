import { describe, expect, it } from "vitest";
import { horizontalRemainder } from "./horizontalRemainder";

describe("horizontal preview remaining regular rows", () => {
  it("counts unplayed games, not expanded rows", () => {
    expect(horizontalRemainder(84, 60, 120, "perGame", 2)).toMatchObject({
      rows: 168,
      estimated: false
    });
  });
  it.each(["perScore", "perDiff", "perOpScore"] as const)(
    "projects %s with only expanded played regular rows",
    mode => {
      expect(horizontalRemainder(10, 134, 1066, mode, 2)).toMatchObject({
        rows: 80,
        estimated: true
      });
    }
  );
  it("renders no slots at the end, or for a regular-only forecast with no observations", () => {
    expect(horizontalRemainder(0, 144, 1113, "perScore", 1).rows).toBe(0);
    expect(horizontalRemainder(144, 0, 0, "perScore", 1)).toMatchObject({
      rows: 0,
      unknown: true
    });
  });
});
