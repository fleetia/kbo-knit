import { describe, expect, it } from "vitest";
import { DEFAULT_STATE } from "../constants/defaults";
import { isAppState } from "../cloud/validation";
import { switchTeam } from "./teamPalette";

describe("team yarn palettes", () => {
  it("restores each team's home, away and cancellation yarn from a legacy save", () => {
    const original = {
      ...DEFAULT_STATE,
      awaySame: false,
      colors: {
        ...DEFAULT_STATE.colors,
        homeWin: "#123456",
        homeCancel: "#112233",
        awayWin: "#abcdef",
        awayCancel: "#654321"
      },
      checked: { first: true }
    };
    const lg = switchTeam(original, "LG");
    expect(lg.colors).toEqual({
      ...original.colors,
      homeWin: "#C30037",
      homeDraw: "#aab7b8",
      homeLoss: "#000000"
    });
    const customized = { ...lg, colors: { ...lg.colors, awayWin: "#445566" } };
    const back = switchTeam(customized, "HANWHA");
    expect(back.colors).toEqual(original.colors);
    expect(back.checked).toEqual(original.checked);
    expect(back.awaySame).toBe(false);
    expect(switchTeam(JSON.parse(JSON.stringify(back)), "LG").colors).toEqual(
      customized.colors
    );
  });
  it("accepts old and new cloud snapshots but rejects invalid saved palettes", () => {
    expect(isAppState(DEFAULT_STATE)).toBe(true);
    expect(isAppState(switchTeam(DEFAULT_STATE, "LG"))).toBe(true);
    expect(
      isAppState({
        ...DEFAULT_STATE,
        teamPalettes: { LG: { homeWin: "orange" } }
      })
    ).toBe(false);
    expect(
      isAppState({
        ...DEFAULT_STATE,
        teamPalettes: { UNKNOWN: DEFAULT_STATE.colors }
      })
    ).toBe(false);
  });
});
