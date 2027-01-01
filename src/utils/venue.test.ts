import { describe, it, expect } from "vitest";
import { DEFAULT_STATE } from "../constants/defaults";
import type { AppState, Game, Venue } from "../types/game.types";
import { progressKey, switchProject } from "./venue";
import {
  paletteOf,
  paletteUrl,
  readPaletteLink,
  applyPalette
} from "./paletteLink";
import { regularSchedule } from "./regularSchedule";
import { applyOfficialGameMatches } from "./officialGameProgress";
import {
  changeRowLayout,
  editVisibleRows,
  resolveRowProgress
} from "./rowProgress";
import { getTeamGames, buildScarfRows } from "./gameUtils";
import { scarfColorsOf } from "./scarfColors";
import { isAppState } from "../cloud/validation";

const original: AppState = {
  ...DEFAULT_STATE,
  season: 2026,
  team: "LG",
  checked: { allRow: true }
};
const home: Game = {
  gameKey: "local",
  date: "2026-04-01",
  seriesType: "REGULAR_SEASON",
  homeTeam: "LG",
  awayTeam: "KIA",
  homeScore: 5,
  awayScore: 1
};
const away: Game = {
  ...home,
  gameKey: "away",
  date: "2026-04-02",
  homeTeam: "KIA",
  awayTeam: "LG"
};
const rows = (s: AppState, g: Game[]) =>
  buildScarfRows(
    getTeamGames(g, s.team, s.series, s.venue),
    s.team,
    scarfColorsOf(s)
  );
const select = (s: AppState, venue: Venue) => switchProject(s, { ...s, venue });
describe("independent scarf projects", () => {
  it("keeps legacy all keys and round-trips team, season and venue without borrowing progress", () => {
    const h = { ...select(original, "home"), checked: { homeRow: true } };
    const a = { ...select(h, "away"), checked: { awayRow: true } };
    const other = switchProject(a, {
      season: 2025,
      team: "KIA",
      venue: "home"
    });
    expect(other.checked).toEqual({});
    const active = switchProject(other, h);
    expect(active.checked).toEqual(h.checked);
    expect(select(active, "away").checked).toEqual(a.checked);
    expect(select(active, "all").checked).toEqual(original.checked);
    expect(progressKey(original)).toBe("2026-LG");
  });
  it("filters all series and keeps a legitimate scoreless draw using league-wide scores", () => {
    const g = [
      { ...home, homeScore: 0, awayScore: 0 },
      { ...home, gameKey: "other", homeTeam: "KT" as const },
      away,
      { ...home, gameKey: "pre", seriesType: "PRESEASON" as const }
    ];
    expect(
      getTeamGames(g, "LG", ["REGULAR_SEASON"], "home").map(x => x.gameKey)
    ).toEqual(["local"]);
    expect(
      getTeamGames(g, "LG", ["PRESEASON", "REGULAR_SEASON"], "away")
    ).toEqual([away]);
  });
  it("keeps checks independent across row migration, official replacement and undo", () => {
    const official = { ...home, gameKey: "official" };
    const s: AppState = {
      ...select(original, "home"),
      customGames: [home],
      checked: { local: true },
      checkedMap: {
        "2026-LG": { local: true },
        "2026-KIA-away": { local: true },
        "2026-LG-away": { away: true }
      }
    };
    const migrated = changeRowLayout(s, { rowCount: 2 });
    const replaced = applyOfficialGameMatches(migrated, [
      { custom: home, official }
    ]);
    for (const [team, venue] of [
      ["LG", "home"],
      ["LG", "all"],
      ["KIA", "away"]
    ] as const) {
      const state = switchProject(replaced, { season: 2026, team, venue });
      expect(
        resolveRowProgress(state, rows(state, [official, away])).checked
      ).toEqual({ "official-0": true, "official-1": true });
    }
    const a = select(replaced, "away");
    expect(resolveRowProgress(a, rows(a, [official, away])).checked).toEqual({
      "away-0": true,
      "away-1": true
    });
    const edit = editVisibleRows(
      replaced,
      rows(replaced, [official]),
      ["official-0"],
      false
    );
    expect(edit.undo(a)).toBe(a);
    expect(
      resolveRowProgress(edit.undo(edit.next), rows(replaced, [official]))
        .checked
    ).toEqual({ "official-0": true, "official-1": true });
  });
  it("links round-trip venue, legacy links restore all, and invalid venue is rejected", () => {
    const h = { ...select(original, "home"), checked: { h: true } };
    const link = (s: AppState) =>
      readPaletteLink(new URL(paletteUrl(s, "https://example.test")).hash);
    expect(link(h)).toEqual({
      kind: "preview",
      palette: { ...paletteOf(original), venue: "home" }
    });
    const legacy = link(original);
    expect(legacy.kind).toBe("preview");
    if (legacy.kind !== "preview") throw Error();
    expect(applyPalette(h, legacy.palette).checked).toEqual(original.checked);
    expect(applyPalette(h, legacy.palette).venue).toBe("all");
    expect(isAppState(original)).toBe(true);
    expect(isAppState({ ...h, venue: "both" })).toBe(false);
    expect(
      readPaletteLink(
        "#palette=v1." +
          encodeURIComponent(JSON.stringify({ ...paletteOf(h), venue: "both" }))
      ).kind
    ).toBe("invalid");
  });
  it("counts only assigned matching fixtures; no inference from 144/2", () => {
    const unplayed = (g: Game) => ({ ...g, homeScore: null, awayScore: null });
    const fixture = [
      home,
      { ...unplayed(home), gameKey: "h", date: "2026-04-05" },
      unplayed(away)
    ];
    const h = regularSchedule(fixture, "LG", "2026-04-03", fixture, "home");
    const a = regularSchedule(fixture, "LG", "2026-04-03", fixture, "away");
    expect([
      h.remaining,
      h.played,
      h.excludedUnassigned,
      h.upcoming[0]?.gameKey
    ]).toEqual([1, 1, 141, "h"]);
    expect([a.remaining, a.played, a.awaitingResults[0]?.gameKey]).toEqual([
      1,
      0,
      "away"
    ]);
    const finished = Array.from({ length: 144 }, (_, i) => ({
      ...home,
      gameKey: "f" + i
    }));
    expect(
      regularSchedule(finished, "LG", "2027-01-01", finished, "home").remaining
    ).toBe(0);
  });
});
