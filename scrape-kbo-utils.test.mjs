import { describe, expect, it } from "vitest";
import {
  isCancelledGame,
  parseOptions,
  mergeSnapshots,
  isPostseasonPlaceholder
} from "./scrape-kbo-utils.mjs";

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

describe("schedule snapshots", () => {
  it("handles all months, local dates and rejects invalid options", () => {
    expect(parseOptions(["2027", "--all"])).toEqual({
      season: 2027,
      months: [3, 4, 5, 6, 7, 8, 9, 10, 11]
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
  ).toEqual({ season: 2027, months: [3, 4, 5] });
  expect(
    parseOptions(["--next-month"], new Date("2027-12-10T00:00:00Z"))
  ).toEqual({ season: 2027, months: [12] });
});

describe("KST daily scrape coverage", () => {
  it.each([
    ["2026-04-30T18:00:00Z", [4, 5]],
    ["2026-10-31T18:00:00Z", [10, 11]],
    ["2026-11-30T18:00:00Z", [11, 12]],
    ["2026-11-01T18:00:00Z", [11]]
  ])("collects both dates without a duplicate month at %s", (time, months) => {
    expect(parseOptions([], new Date(time))).toEqual({ season: 2026, months });
  });

  it("includes the previous month with --next-month", () => {
    expect(
      parseOptions(["--next-month"], new Date("2026-04-30T18:00:00Z")).months
    ).toEqual([4, 5, 6]);
  });

  it("does not fetch last December using the new season ID", () => {
    expect(parseOptions([], new Date("2026-12-31T18:00:00Z"))).toEqual({
      season: 2027,
      months: [1]
    });
  });
});

describe("November schedule collection", () => {
  it("includes November exactly once on a full-season run", () => {
    expect(parseOptions(["2026", "--all"]).months).toEqual([
      3, 4, 5, 6, 7, 8, 9, 10, 11
    ]);
  });
  it("uses Korean dates for a daily run at the November boundary", () => {
    expect(parseOptions([], new Date("2026-10-31T18:00:00Z"))).toEqual({
      season: 2026,
      months: [10, 11]
    });
  });
  it.each(["WC\n승리팀", "준PO\n승리팀", "PO 승리팀"])(
    "skips the undecided slot %s",
    name => {
      expect(isPostseasonPlaceholder(name)).toBe(true);
    }
  );
  it.each(["삼성", "KT", "알 수 없는 팀"])(
    "does not treat %s as an undecided slot",
    name => {
      expect(isPostseasonPlaceholder(name)).toBe(false);
    }
  );
});
