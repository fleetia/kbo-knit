// Run after "pnpm build": node scripts/verify-remaining-games.mjs [baseline-dist] [screenshots-directory]
// Uses only synthetic in-memory fixtures, never a user's profile or the live KBO feed.
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname, join, basename } from "node:path";
import { chromium } from "playwright";

const [before, shots] = process.argv.slice(2);
const games = Array.from({ length: 135 }, (_, i) => ({
  gameKey: "sample-" + i,
  date: new Date(Date.UTC(2027, 2, 20 + i)).toISOString().slice(0, 10),
  awayTeam: i % 2 ? "LG" : "HANWHA",
  homeTeam: i % 2 ? "HANWHA" : "LG",
  awayScore: null,
  homeScore: null,
  seriesType: "REGULAR_SEASON"
}));
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : undefined
);
try {
  if (shots) await mkdir(shots, { recursive: true });
  for (const [version, dir] of [
    ...(before ? [["before", before]] : []),
    ["after", "dist"]
  ]) {
    for (const width of [390, 1440]) {
      const ctx = await browser.newContext({
        viewport: { width, height: width === 390 ? 844 : 900 },
        serviceWorkers: "block",
        timezoneId: "Asia/Seoul"
      });
      await ctx.addInitScript(() => {
        // Disable service worker registration on this offline, fully routed origin.
        Reflect.deleteProperty(Navigator.prototype, "serviceWorker");
        localStorage.setItem(
          "kbo-knit",
          JSON.stringify({
            team: "HANWHA",
            season: 2027,
            activeTab: "pattern",
            rowMode: "perGame",
            rowCount: 2
          })
        );
      });
      let midseason = false;
      await ctx.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (
          url.hostname === "cdn.jsdelivr.net" &&
          /^KBO-Dia-Gothic_(light|medium|bold)\.woff$/.test(
            basename(url.pathname)
          ) &&
          process.env.KBO_FONT_DIR
        )
          return route.fulfill({
            body: await readFile(
              join(process.env.KBO_FONT_DIR, basename(url.pathname))
            ),
            contentType: "font/woff",
            headers: { "access-control-allow-origin": "*" }
          });
        if (url.origin !== "https://kbo.test") return route.abort();
        if (url.pathname === "/data/2027.json")
          return route.fulfill({
            json: {
              season: 2027,
              games: midseason
                ? [
                    { ...games[0], awayScore: 3, homeScore: 1 },
                    ...games.slice(1)
                  ]
                : games
            }
          });
        if (url.pathname === "/data/seasons.json")
          return route.fulfill({ json: [2027, 2026, 2025] });
        if (
          url.pathname.startsWith("/api/") ||
          url.pathname.startsWith("/v1/") ||
          url.pathname.startsWith("/auth/")
        )
          return route.fulfill({ status: 401 });
        const file = resolve(
          dir,
          "." + (url.pathname === "/" ? "/index.html" : url.pathname)
        );
        const contentType = {
          ".js": "application/javascript",
          ".css": "text/css",
          ".html": "text/html",
          ".json": "application/json",
          ".png": "image/png"
        }[extname(file)];
        try {
          return await route.fulfill({
            body: await readFile(file),
            contentType
          });
        } catch {
          return route.fulfill({ status: 404 });
        }
      });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.clock.setFixedTime(new Date("2026-12-21T17:00:00+09:00"));
      await page.goto("https://kbo.test/");
      const after = version === "after";
      for (const [tab, name] of [
        ["pattern", "목도리 패턴"],
        ["guide", "뜨개 가이드"]
      ]) {
        await page.getByRole("tab", { name, exact: true }).click();
        if (after) {
          await page
            .getByText(
              "한화 이글스 · 3월 20일 개막 · 남은 경기 144 · 예상 288단"
            )
            .waitFor();
          await page.getByText("추후 편성 9경기").waitFor();
          assert.equal(await page.getByRole("checkbox").count(), 0);
          assert.equal(
            await page.getByRole("button", { name: /이미지로 저장/ }).count(),
            0
          );
          if (tab === "guide") {
            assert.equal(await page.getByRole("listitem").count(), 10);
            await page.getByText(/3월 20일 \(토\)/).waitFor();
          } else {
            const forecast = page.getByRole("region", { name: /예정 패턴/ });
            assert.equal(await forecast.locator("span").count(), 288);
            const geometry = await forecast
              .locator("span")
              .first()
              .boundingBox();
            assert.equal(geometry.height, width < 768 ? 10 : 12);
            assert.ok(geometry.width > 290);
            assert.equal(
              await forecast.evaluate(
                el => el.scrollHeight === el.clientHeight
              ),
              true
            );
          }
        } else await page.getByText("진행된 경기가 없습니다.").waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth
          ),
          "viewport overflows"
        );
        if (shots)
          await page.screenshot({
            path: join(shots, version + "-" + tab + "-" + width + ".png")
          });
      }
      if (after) {
        await page.getByRole("button", { name: "더 보기" }).click();
        assert.equal(await page.getByRole("listitem").count(), 20);
        await page.getByRole("tab", { name: "옵션", exact: true }).click();
        await page
          .getByRole("option", { name: "2027", exact: true })
          .waitFor({ state: "attached" });
        await page.getByRole("radio", { name: /^득점당/ }).press("Space");
        await page
          .getByRole("tab", { name: "뜨개 가이드", exact: true })
          .click();
        assert.equal(await page.getByText(/예상 \d+단/).count(), 0);
        await page
          .getByRole("tab", { name: "단수 카운터", exact: true })
          .click();
        assert.equal(
          await page.getByRole("button", { name: /다음 단/ }).count(),
          0
        );
        await page.getByRole("tab", { name: "옵션", exact: true }).click();
        await page.getByRole("radio", { name: /^경기당/ }).press("Space");
        midseason = true;
        await page.reload();
        const pattern = page.getByRole("tab", {
          name: "목도리 패턴",
          exact: true
        });
        await pattern.click();
        await page.getByText("여기부터 남은 경기 143 · 예상 286단").waitFor();
        assert.equal(
          await page.getByRole("button", { name: /단, / }).count(),
          2
        );
        await page
          .getByRole("tab", { name: "뜨개 가이드", exact: true })
          .click();
        await page.getByText("0 / 2단 완료 (0%)").waitFor();
        assert.equal(await page.getByRole("checkbox").count(), 2);
        await page.getByRole("checkbox").first().check();
        await page.getByText("1 / 2단 완료 (50%)").waitFor();
        assert.equal(await page.getByRole("listitem").count(), 10);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
console.log("Regular-season preopening UI checks passed");
