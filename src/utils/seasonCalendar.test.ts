import { describe, expect, it } from "vitest";
import {
  defaultSeason,
  expectedMissingSeason,
  koreaDate,
  seasonNotStarted
} from "./seasonCalendar";
import type { Game } from "../types/game.types";

const match: Game = {
  gameKey: "a",
  date: "2027-03-20",
  homeTeam: "HANWHA",
  awayTeam: "LG",
  seriesType: "REGULAR_SEASON",
  homeScore: null,
  awayScore: null
};
describe("Korean season boundaries", () => {
  it.each([
    ["2026-12-31T15:00:00Z", "2027-01-01", 2026],
    ["2027-02-28T14:59:59Z", "2027-02-28", 2026],
    ["2027-02-28T15:00:00Z", "2027-03-01", 2027]
  ] as const)("%s", (utc, day, season) => {
    expect(koreaDate(new Date(utc))).toBe(day);
    expect(defaultSeason(new Date(utc))).toBe(season);
  });
  it("never treats a missing archive or an in-season 404 as preseason", () => {
    const now = new Date("2027-02-01T00:00:00Z");
    expect(expectedMissingSeason(2026, now)).toBe(false);
    expect(expectedMissingSeason(2027, now)).toBe(true);
    expect(expectedMissingSeason(2027, new Date("2027-05-01"))).toBe(false);
  });
  it("looks across the season, not the selected team or postseason filter", () => {
    const now = new Date("2027-03-15");
    expect(seasonNotStarted(2027, [match], now)).toBe(true);
    expect(
      seasonNotStarted(
        2027,
        [{ ...match, date: "2027-03-13", homeScore: 2, awayScore: 1 }],
        now
      )
    ).toBe(false);
    expect(seasonNotStarted(2026, [], now)).toBe(false);
  });
});
