import { describe, expect, it } from "vitest";
import { estimateScarfLength } from "./scarfLength";

describe("estimateScarfLength", () => {
  it("estimates only checked rows in the active pattern and rounds centimeters", () => {
    const keys = Array.from({ length: 144 }, (_, i) => String(i));
    expect(
      estimateScarfLength(keys, { "0": true, "1": false, old: true }, 28)
    ).toEqual({ knittedCm: 0, patternCm: 51 });
    expect(
      estimateScarfLength(
        keys.slice(0, 3),
        { "0": true, "2": true, old: true },
        5
      )
    ).toEqual({ knittedCm: 4, patternCm: 6 });
  });
  it.each([undefined, 0, -1, NaN, Infinity])(
    "hides absent or invalid gauge (%s)",
    gauge => {
      expect(estimateScarfLength(["a"], {}, gauge)).toBeNull();
    }
  );
  it("accepts fractional swatches and empty patterns", () => {
    expect(estimateScarfLength([], {}, 27.5)).toEqual({
      knittedCm: 0,
      patternCm: 0
    });
    expect(estimateScarfLength(["a", "b", "c"], { b: true }, 2.5)).toEqual({
      knittedCm: 4,
      patternCm: 12
    });
  });
});
