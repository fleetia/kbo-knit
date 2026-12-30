import { expect, it } from "vitest";
import seasons from "../data/seasons.json";
import y2021 from "../data/2021.json";
import y2022 from "../data/2022.json";
import y2023 from "../data/2023.json";
import y2024 from "../data/2024.json";

const rankDeciders = new Set(["20211031-KT-SAMSUNG-1", "20241001-SSG-KT-1"]);
for (const archive of [y2021, y2022, y2023, y2024]) {
  it(`preserves the verified regular season for all ten clubs in ${archive.season}`, () => {
    expect(seasons).toContain(archive.season);
    expect(new Set(archive.games.map(g => g.gameKey)).size).toBe(
      archive.games.length
    );
    const regular = archive.games.filter(
      g =>
        g.seriesType === "REGULAR_SEASON" &&
        g.homeScore !== null &&
        g.awayScore !== null
    );
    const counts = new Map<string, number>();
    for (const game of regular.filter(g => !rankDeciders.has(g.gameKey))) {
      for (const team of [game.homeTeam, game.awayTeam])
        counts.set(team, (counts.get(team) ?? 0) + 1);
    }
    expect(counts.size).toBe(10);
    expect(new Set(counts.values())).toEqual(new Set([144]));
    const expectedDeciders = [...rankDeciders].filter(key =>
      key.startsWith(String(archive.season))
    );
    expect(
      regular.filter(g => rankDeciders.has(g.gameKey)).map(g => g.gameKey)
    ).toEqual(expectedDeciders);
  });
}

it("counts the resumed 2024 Korean Series opener only once, separately from game two", () => {
  const games = y2024.games.filter(
    g =>
      g.seriesType === "POSTSEASON" &&
      ["2024-10-21", "2024-10-23"].includes(g.date)
  );
  expect(games.map(g => [g.gameKey, g.awayScore, g.homeScore])).toEqual([
    ["20241021-SAMSUNG-KIA-1", 1, 5],
    ["20241023-SAMSUNG-KIA-1", 3, 8]
  ]);
});
