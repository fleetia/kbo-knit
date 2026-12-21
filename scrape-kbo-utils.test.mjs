import { describe, expect, it } from "vitest";
import { isCancelledGame } from "./scrape-kbo-utils.mjs";

describe("isCancelledGame", () => {
  it.each(["우천취소", "한파취소", "강설취소", "그라운드사정", "기타"])(
    "점수가 없고 취소 사유가 %s이면 취소로 판정한다",
    reason => {
      expect(isCancelledGame([], reason)).toBe(true);
    }
  );

  it.each(["", "-"])("상태가 %s이면 예정 경기로 판정한다", reason => {
    expect(isCancelledGame([], reason)).toBe(false);
  });

  it("점수가 있으면 상태 문구와 관계없이 취소가 아니다", () => {
    expect(isCancelledGame([3, 5], "기타")).toBe(false);
  });
});

import { parseOptions, mergeSnapshots } from "./scrape-kbo-utils.mjs";
describe("schedule snapshots", () => {
  it("handles all months, local dates and rejects invalid options", () => {
    expect(parseOptions(["2027", "--all"])).toEqual({
      season: 2027,
      months: [3, 4, 5, 6, 7, 8, 9, 10]
    });
    expect(parseOptions([], new Date("2026-12-31T18:00Z"))).toEqual({
      season: 2027,
      months: [1]
    });
    expect(() => parseOptions(["2027foo"])).toThrow();
  });
  it("distinguishes cancellation reasons from neutral schedule notes", () => {
    expect(isCancelledGame([], "더블헤더 1차전")).toBe(false);
    expect(isCancelledGame([], "우천 취소")).toBe(true);
  });
  it("drops stale pending entries only in verified scopes; other months and results survive", () => {
    const g = (id, date, extra = {}) => ({
      gameKey: id,
      date,
      seriesType: "REGULAR_SEASON",
      awayScore: null,
      homeScore: null,
      ...extra
    });
    const source = [
      g("stale", "2027-03-20"),
      g("played", "2027-03-21", { homeScore: 4, awayScore: 3 }),
      g("rain", "2027-03-22", { status: "cancelled" }),
      g("later", "2027-04-20")
    ];
    expect(
      mergeSnapshots(source, [
        { month: 3, series: "REGULAR_SEASON", games: [] }
      ]).map(x => x.gameKey)
    ).toEqual(["played", "rain", "later"]);
    expect(mergeSnapshots(source, [])).toEqual(source);
  });
});

it("refreshes the current and following KST calendar month on a scheduled run", () => {
  expect(
    parseOptions(["--next-month"], new Date("2027-03-31T15:30:00Z"))
  ).toEqual({ season: 2027, months: [4, 5] });
  expect(
    parseOptions(["--next-month"], new Date("2027-12-10T00:00:00Z"))
  ).toEqual({ season: 2027, months: [12] });
});
