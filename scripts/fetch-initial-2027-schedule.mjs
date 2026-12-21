// This artifact-only collector matches the request used by the official KBO schedule page.
import assert from "node:assert/strict";
import { readdirSync, writeFileSync } from "node:fs";

const URL = "https://www.koreabaseball.com/ws/Schedule.asmx/GetScheduleList";
const PAGE = "https://www.koreabaseball.com/Schedule/Schedule.aspx";
const teams = new Map(
  Object.entries({
    삼성: "SAMSUNG",
    키움: "KIWOOM",
    LG: "LG",
    두산: "DOOSAN",
    KIA: "KIA",
    NC: "NC",
    한화: "HANWHA",
    SSG: "SSG",
    KT: "KT",
    롯데: "LOTTE"
  })
);
async function fetchRows(season, month, series) {
  const label = `${season}-${month} (${series})`;
  const response = await fetch(URL, {
    method: "POST",
    headers: { "X-Requested-With": "XMLHttpRequest", Referer: PAGE },
    body: new URLSearchParams({
      leId: "1",
      srIdList: series,
      seasonId: season,
      gameMonth: month,
      teamId: ""
    }),
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) throw new Error(`KBO ${label}: HTTP ${response.status}`);
  const data = await response.json().catch(error => {
    throw new Error(`KBO ${label}: invalid schedule JSON`, { cause: error });
  });
  if (
    !Array.isArray(data.rows) ||
    data.code !== null ||
    data.result_cd !== null
  )
    throw new Error(`KBO ${label}: unexpected schedule response`);
  console.log(`KBO ${label}: ${data.rows.length} rows`);
  return data.rows;
}
if (process.argv[2] === "--check-empty") {
  assert.equal((await fetchRows("2026", "05", "1")).length, 0);
  console.log("Official May 2026 preseason response confirmed: rows: []");
} else {
  const games = [];
  const counts = new Map();
  let date;
  for (let m = 3; m <= 10; m++) {
    const month = String(m).padStart(2, "0");
    date = undefined;
    for (const item of await fetchRows("2027", month, "0,9,6")) {
      assert.ok(Array.isArray(item.row), "Unrecognized KBO fixture row");
      const rawDate = item.row.find(c => c.Class === "day")?.Text;
      if (rawDate !== undefined) {
        const match = rawDate.match(/^(\d\d)\.(\d\d)\([일월화수목금토]\)$/);
        assert.ok(
          match && match[1] === month,
          `Unexpected fixture date: ${rawDate}`
        );
        date = `2027-${match[1]}-${match[2]}`;
      }
      assert.ok(date, "Missing fixture date");
      const play = item.row.find(c => c.Class === "play")?.Text ?? "";
      const match = play.match(
        /^<span>([^<>]+)<\/span><em><span>vs<\/span><\/em><span>([^<>]+)<\/span>$/i
      );
      const awayTeam = match && teams.get(match[1]);
      const homeTeam = match && teams.get(match[2]);
      assert.ok(
        awayTeam && homeTeam && awayTeam !== homeTeam,
        `Unexpected initial fixture row: ${play}`
      );
      const key = [date.replaceAll("-", ""), awayTeam, homeTeam].join("-");
      const n = (counts.get(key) ?? 0) + 1;
      counts.set(key, n);
      games.push({
        gameKey: `${key}-${n}`,
        seriesType: "REGULAR_SEASON",
        date,
        awayTeam,
        homeTeam,
        awayScore: null,
        homeScore: null
      });
    }
  }
  const count = team =>
    games.filter(g => g.awayTeam === team || g.homeTeam === team).length;
  const byTeam = Object.fromEntries(
    [...teams.values()].map(team => [team, count(team)])
  );
  assert.equal(games.length, 675);
  assert.ok(
    Object.values(byTeam).every(n => n === 135),
    JSON.stringify(byTeam)
  );
  assert.equal(games[0].date, "2027-03-20");
  assert.equal(games.at(-1).date, "2027-08-29");
  const dir = new globalThis.URL("../data/", import.meta.url);
  writeFileSync(
    new globalThis.URL("2027.json", dir),
    JSON.stringify({ season: 2027, games }, null, 2) + "\n"
  );
  const seasons = readdirSync(dir)
    .filter(f => /^20\d{2}\.json$/.test(f))
    .map(f => Number(f.slice(0, 4)))
    .sort((a, b) => b - a);
  writeFileSync(
    new globalThis.URL("seasons.json", dir),
    JSON.stringify(seasons) + "\n"
  );
  console.log(
    JSON.stringify({ season: 2027, fixtures: games.length, teams: byTeam })
  );
}
