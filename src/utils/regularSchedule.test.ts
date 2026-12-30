import { describe, it, expect } from "vitest";
import type { Game } from "../types/game.types";
import { regularSchedule } from "./regularSchedule";
const match = (id: string, date: string, more: Partial<Game> = {}): Game => ({
  gameKey: id,
  date,
  awayTeam: "HANWHA",
  homeTeam: "LG",
  awayScore: null,
  homeScore: null,
  seriesType: "REGULAR_SEASON",
  ...more
});
describe("official regular-season schedule", () => {
  it("does not double count cancellations and makeup fixtures, while retaining both ends of a doubleheader", () => {
    const dh1 = match("20270321-HH-LG-1", "2027-03-21"),
      dh2 = { ...dh1, gameKey: "20270321-HH-LG-2" };
    const fixture = [
      match("rain", "2027-03-19", { status: "cancelled" }),
      match("ended", "2027-03-20", { awayScore: 5, homeScore: 5 }),
      dh1,
      dh1,
      dh2,
      match("exhibition", "2027-03-22", { seriesType: "PRESEASON" }),
      match("other", "2027-03-22", { awayTeam: "KIA" }),
      match("old-pending", "2027-03-11")
    ];
    const r = regularSchedule(fixture, "HANWHA", "2027-03-21");
    expect(r.played).toBe(1);
    expect(r.remaining).toBe(143);
    expect(r.unassigned).toBe(140);
    expect(r.upcoming.map(x => x.gameKey)).toEqual([dh1.gameKey, dh2.gameKey]);
    expect(r.awaitingResults.map(g => g.gameKey)).toEqual(["old-pending"]);
    expect(r.opening).toBeNull();
  });
  it("counts a manually entered result once and leaves the other doubleheader game scheduled", () => {
    const date = "2027-03-20";
    const first = match("20270320-HANWHA-LG-1", date);
    const second = match("20270320-HANWHA-LG-2", date);
    const manual = match("custom-1", date, { awayScore: 5, homeScore: 3 });
    const r = regularSchedule([first, second], "HANWHA", date, [
      first,
      second,
      manual
    ]);
    expect(r.played).toBe(1);
    expect(r.remaining).toBe(143);
    expect(r.upcoming.map(g => g.gameKey)).toEqual([second.gameKey]);
    expect(r.unassigned).toBe(142);
  });
  it("counts a real scoreless draw on a scored league date", () => {
    const fixture = [
      match("draw", "2027-03-20", { awayScore: 0, homeScore: 0 }),
      match("other", "2027-03-20", {
        awayTeam: "KT",
        homeTeam: "KIWOOM",
        awayScore: 6,
        homeScore: 3
      })
    ];
    expect(regularSchedule(fixture, "HANWHA", "2027-03-21").remaining).toBe(
      143
    );
  });
  it("separates dated and unassigned fixtures before opening", () => {
    const r = regularSchedule(
      [match("opening", "2027-03-20")],
      "HANWHA",
      "2026-12-21"
    );
    expect([r.played, r.remaining, r.opening, r.unassigned]).toEqual([
      0,
      144,
      "2027-03-20",
      143
    ]);
  });
});
