import { chromium } from "playwright";
import {
  writeFileSync,
  readFileSync,
  mkdirSync,
  existsSync,
  renameSync,
  readdirSync
} from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import {
  isCancelledGame,
  isPostseasonPlaceholder,
  parseOptions,
  mergeSnapshots
} from "./scrape-kbo-utils.mjs";

const KBO_URL = "https://www.koreabaseball.com/Schedule/Schedule.aspx";
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");

const TEAM_CODE_MAP = {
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
};

const SERIES_MAP = {
  1: "PRESEASON",
  "0,9,6": "REGULAR_SEASON",
  6: "REGULAR_SEASON",
  "3,4,5,7": "POSTSEASON"
};

const toTeamCode = name => {
  const trimmed = name.trim();
  return (
    Object.entries(TEAM_CODE_MAP).find(([k]) => trimmed.includes(k))?.[1] ??
    trimmed
  );
};

const parseDate = (text, season) => {
  const m = text.match(/(\d+)\.(\d+)/);
  return m
    ? `${season}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`
    : null;
};

const makeGameKey = (date, away, home, n) =>
  `${date.replace(/-/g, "")}-${away}-${home}-${n}`;

const options = (page, sel) =>
  page.$$eval(`${sel} option`, os => os.map(o => o.value));

const select = async (page, sel, val) => {
  if ((await page.locator(sel).inputValue()) === val) return;
  if (!(await options(page, sel)).includes(val))
    throw new Error(`KBO does not offer ${sel}=${val}`);
  const [response] = await Promise.all([
    page.waitForResponse(
      r =>
        r.url().includes("GetScheduleList") ||
        (r.request().isNavigationRequest() && r.frame() === page.mainFrame())
    ),
    page.selectOption(sel, val)
  ]);
  if (!response.ok())
    throw new Error(`KBO schedule request failed: ${response.status()}`);
  const failure = await response.finished();
  if (failure) throw failure;
  await page.waitForLoadState("networkidle");
  if ((await page.locator(sel).inputValue()) !== val)
    throw new Error("Schedule selection not applied");
};

const parseTeams = async playCell => {
  const spans = await playCell.locator("> span, > a > span").allInnerTexts();
  if (spans.length >= 2) {
    return {
      away: toTeamCode(spans[0]),
      home: toTeamCode(spans[spans.length - 1])
    };
  }
  const parts = (await playCell.innerText())
    .replace(/\d+/g, "")
    .split("vs")
    .map(s => s.trim());
  return parts.length >= 2
    ? { away: toTeamCode(parts[0]), home: toTeamCode(parts[1]) }
    : null;
};

const parseScores = async playCell => {
  const spans = await playCell.locator("em > span").allInnerTexts();
  return spans.map(s => parseInt(s.trim())).filter(n => !isNaN(n));
};

const parseRow = async (row, season, seriesValue, state) => {
  if ((await row.locator("td.play").count()) === 0) {
    return null;
  }

  if ((await row.locator("td.day").count()) > 0) {
    state.date = parseDate(await row.locator("td.day").innerText(), season);
  }
  if (!state.date) {
    throw new Error("Missing date in fixture row");
  }

  const playCell = row.locator("td.play");
  const teams = await parseTeams(playCell);
  if (!teams) {
    throw new Error("Could not parse KBO teams");
  }
  if (
    SERIES_MAP[seriesValue] === "POSTSEASON" &&
    (isPostseasonPlaceholder(teams.away) || isPostseasonPlaceholder(teams.home))
  )
    return null;
  if (
    !Object.values(TEAM_CODE_MAP).includes(teams.away) ||
    !Object.values(TEAM_CODE_MAP).includes(teams.home)
  )
    throw new Error("Unrecognized league team");

  const scores = await parseScores(playCell);
  if (scores.length !== 0 && scores.length !== 2)
    throw new Error("Incomplete KBO score pair");
  const cancellationReason = await row.locator("td").last().innerText();
  const cancelled = isCancelledGame(scores, cancellationReason);
  const key = `${state.date.replace(/-/g, "")}-${teams.away}-${teams.home}`;
  const n = (state.counts[key] = (state.counts[key] ?? 0) + 1);

  return {
    gameKey: makeGameKey(state.date, teams.away, teams.home, n),
    seriesType: SERIES_MAP[seriesValue] ?? seriesValue,
    date: state.date,
    awayTeam: teams.away,
    homeTeam: teams.home,
    awayScore: scores[0] ?? null,
    homeScore: scores[1] ?? null,
    ...(cancelled ? { status: "cancelled" } : {})
  };
};

const scrapeMonth = async (page, season, month, series) => {
  await select(page, "#ddlMonth", String(month).padStart(2, "0"));
  await select(page, "#ddlSeries", series);

  const state = { date: null, counts: {} };
  const games = [];
  for (const row of await page.locator("#tblScheduleList tbody tr").all()) {
    const game = await parseRow(row, season, series, state);
    if (game) {
      if (Number(game.date.slice(5, 7)) !== month)
        throw new Error("Stale month in schedule table");
      games.push(game);
    }
  }
  if (!games.length) {
    const message = await page.locator("#tblScheduleList tbody").innerText();
    const knownEmpty =
      /경기.{0,12}(없|미편성)|일정.{0,12}없|데이터.{0,8}없/.test(message);
    if (series !== "0,9,6") {
      console.log(
        `KBO non-regular empty table ${season}-${month} (${series}): ${JSON.stringify(message.trim())}`
      );
      return []; // Recognized table, no playable rows; nothing to overwrite.
    }
    if (!knownEmpty)
      throw new Error(
        `Unrecognized empty schedule for ${season}-${month} (${series})`
      );
  }
  return games;
};

const readExisting = path => {
  if (!existsSync(path)) return [];
  const { games } = JSON.parse(readFileSync(path, "utf-8"));
  if (!Array.isArray(games)) throw new Error("Invalid existing schedule");
  return games;
};

const writeJson = (path, value) => {
  writeFileSync(path + ".tmp", JSON.stringify(value, null, 2) + "\n");
  renameSync(path + ".tmp", path);
};

const main = async () => {
  const args = process.argv.slice(2);
  const checkEmpty = args.length === 1 && args[0] === "--check-empty";
  const { season, months } = checkEmpty
    ? { season: 2026, months: [5] }
    : parseOptions(args);
  const outPath = join(OUT_DIR, `${season}.json`);

  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined
  });
  try {
    const page = await (await browser.newContext()).newPage();
    await page.goto(KBO_URL, { waitUntil: "networkidle", timeout: 30000 });

    await select(page, "#ddlYear", String(season));
    if (checkEmpty) {
      const games = await scrapeMonth(page, season, 5, "1");
      if (games.length)
        throw new Error("Expected no KBO exhibition games in May 2026");
      return;
    }
    // Archived combined regular-season tables omit rank-deciding games even
    // though their series selector is "0,9,6". Use the same KBO schedule
    // request and row parser, also requesting KBO series 6 separately.
    if (args.includes("--all") && season >= 2021 && season <= 2024)
      await page.locator("#ddlSeries").evaluate(select => {
        if (!Array.from(select.options).some(option => option.value === "6"))
          select.add(new Option("순위결정전", "6"));
      });
    const seriesTypes = (await options(page, "#ddlSeries")).filter(s =>
      Object.hasOwn(SERIES_MAP, s)
    );
    if (!seriesTypes.includes("0,9,6"))
      throw new Error("Regular season not found");
    const snapshots = [];
    for (const month of months)
      for (const series of seriesTypes) {
        const games = await scrapeMonth(page, season, month, series);
        if (games.length || series === "0,9,6") {
          snapshots.push({ month, series: SERIES_MAP[series], games });
        }
      }
    const existing = readExisting(outPath);
    const games = mergeSnapshots(existing, snapshots);
    if (!games.length)
      throw new Error("No verified fixtures; season file not written");
    mkdirSync(OUT_DIR, { recursive: true });
    writeJson(outPath, { season, games });
    const seasons = readdirSync(OUT_DIR)
      .filter(
        f => /^20\d{2}\.json$/.test(f) && readExisting(join(OUT_DIR, f)).length
      )
      .map(f => Number(f.slice(0, 4)))
      .sort((a, b) => b - a);
    writeJson(join(OUT_DIR, "seasons.json"), seasons);
  } finally {
    await browser.close();
  }
};

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
