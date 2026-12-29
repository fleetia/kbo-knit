import { describe, expect, it } from "vitest";
import type { Game, ScarfColors } from "../types/game.types";
import { buildScarfRows, expandScarfRows, getTeamGames } from "./gameUtils";
import { seasonRecap } from "./seasonRecap";

const team = "HANWHA";
const color = { win: "#fff", loss: "#111", draw: "#aaa", cancel: "#ccc" };
const colors: ScarfColors = { home: color, away: color };
const game = (
  key: string,
  date: string,
  homeScore: number,
  awayScore: number,
  changes: Partial<Game> = {}
): Game => ({
  gameKey: key,
  date: "2026-04-" + date,
  homeTeam: team,
  awayTeam: "LG",
  homeScore,
  awayScore,
  seriesType: "REGULAR_SEASON",
  ...changes
});
const games = [
  game("a", "01", 3, 1),
  game("b", "02", 4, 4),
  game("c", "03", 0, 0, { status: "cancelled" }),
  game("d", "04", 1, 4, { homeTeam: "KT", awayTeam: team }),
  game("e", "05", 1, 5),
  game("f", "05", 2, 4),
  game("g", "06", 6, 1, { seriesType: "POSTSEASON" })
];
const base = buildScarfRows(
  getTeamGames(games, team, ["REGULAR_SEASON"]),
  team,
  colors
);
describe("season recap", () => {
  it("counts games not rows, ignores unselected series, handles doubleheaders and away margins", () => {
    const r = seasonRecap(expandScarfRows(base, "perGame", 3, 1));
    expect(r.home).toEqual({ win: 1, loss: 2, draw: 1 });
    expect(r.away).toEqual({ win: 1, loss: 0, draw: 0 });
    expect(Object.fromEntries(r.opponents)).toEqual({
      "LG 트윈스": r.home,
      "KT 위즈": r.away
    });
    expect(r.biggest).toMatchObject({
      margin: 3,
      score: "4:1",
      date: "2026-04-04"
    });
    expect(r.best.win).toMatchObject({
      count: 2,
      from: 1,
      to: 10,
      start: "2026-04-01",
      end: "2026-04-04"
    });
    expect(r.best.loss).toMatchObject({ count: 2, from: 11, to: 16 });
  });
  it("maps score-mode bounds with hidden cancellations and does not extend through trailing neutral games", () => {
    const r = seasonRecap(expandScarfRows(base.slice(0, 5), "perScore", 1, 0));
    expect(r.best.win).toMatchObject({ count: 2, from: 1, to: 11 });
    expect(r.best.loss).toMatchObject({ count: 1, from: 12, to: 12 });
    expect(
      seasonRecap(expandScarfRows(base.slice(0, 3), "perGame", 2, 2)).best.win
    ).toMatchObject({ count: 1, from: 1, to: 2 });
  });
  it("returns explicit empty stats and chooses the earliest equal streak", () => {
    expect(seasonRecap([])).toMatchObject({
      biggest: null,
      best: { win: null, loss: null },
      opponents: []
    });
    const rows = [base[0], base[4], base[3]];
    expect(seasonRecap(rows).best.win).toMatchObject({
      start: "2026-04-01",
      end: "2026-04-01"
    });
  });
});
