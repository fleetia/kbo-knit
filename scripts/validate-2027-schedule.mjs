import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { season, games } = JSON.parse(
  readFileSync(new URL("../data/2027.json", import.meta.url), "utf8")
);
assert.equal(season, 2027);
const teams = [
  "SAMSUNG",
  "KIWOOM",
  "LG",
  "DOOSAN",
  "KIA",
  "NC",
  "HANWHA",
  "SSG",
  "KT",
  "LOTTE"
];
const counts = Object.fromEntries(teams.map(team => [team, 0]));
const regular = games.filter(
  g => g.seriesType === "REGULAR_SEASON" && g.status !== "cancelled"
);
assert.equal(regular.length, 675, "Expected 675 initially published fixtures");
assert.equal(
  new Set(regular.map(g => g.gameKey)).size,
  675,
  "Duplicate game keys"
);
for (const g of regular) {
  assert.match(g.date, /^2027-\d{2}-\d{2}$/);
  assert.ok(g.date >= "2027-03-20" && g.date <= "2027-08-29", g.date);
  assert.ok(
    g.homeTeam !== g.awayTeam &&
      Object.hasOwn(counts, g.homeTeam) &&
      Object.hasOwn(counts, g.awayTeam),
    g.gameKey
  );
  counts[g.homeTeam]++;
  counts[g.awayTeam]++;
}
assert.deepEqual(counts, Object.fromEntries(teams.map(team => [team, 135])));
console.log(
  JSON.stringify({ season, games: regular.length, teams: counts }, null, 2)
);
