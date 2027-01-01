import { render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { CURRENT_YEAR, DEFAULT_STATE } from "../src/constants/defaults";
import { paletteUrl } from "../src/utils/paletteLink";
import type { Game } from "../src/types/game.types";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
  localStorage.clear();
});

it("uses the same venue projection in a public preview as in the personal checked scarf", async () => {
  const date = `${CURRENT_YEAR}-06-01`;
  vi.setSystemTime(new Date(date + "T12:00:00+09:00"));
  const home: Game = {
    date,
    gameKey: "home",
    homeTeam: "HANWHA",
    awayTeam: "LG",
    seriesType: "REGULAR_SEASON",
    homeScore: 2,
    awayScore: 1
  };
  const state = {
    ...DEFAULT_STATE,
    season: CURRENT_YEAR,
    team: "HANWHA" as const,
    venue: "home" as const,
    rowMode: "perScore" as const,
    rowCount: 2,
    checked: { "home-0": true },
    activeTab: "pattern" as const
  };
  const games: Game[] = [
    home,
    {
      ...home,
      gameKey: "away",
      homeTeam: "LG",
      awayTeam: "HANWHA",
      homeScore: 1,
      awayScore: 6
    },
    {
      ...home,
      gameKey: "upcoming",
      date: `${CURRENT_YEAR}-06-02`,
      homeScore: null,
      awayScore: null
    },
    {
      ...home,
      gameKey: "upcoming-away",
      date: `${CURRENT_YEAR}-06-03`,
      homeTeam: "LG",
      awayTeam: "HANWHA",
      homeScore: null,
      awayScore: null
    }
  ];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.includes("seasons.json")
        ? Response.json([CURRENT_YEAR])
        : url.startsWith("/data/")
          ? Response.json({ season: CURRENT_YEAR, games })
          : Response.json({}, { status: 401 })
    )
  );
  localStorage.setItem("kbo-knit", JSON.stringify(state));
  const expected = "남은 정규시즌 1경기 · 예상 4단";
  const page = render(<App />);
  const personal = within(
    await screen.findByRole("region", { name: "가로 미리보기" })
  );
  expect(await personal.findByText(expected)).toBeTruthy();
  expect(
    await personal.findByText("1단까지 떴어요 · 지금까지 나온 단의 25%")
  ).toBeTruthy();
  page.unmount();
  history.replaceState(
    null,
    "",
    new URL(paletteUrl(state, "https://example.org/")).hash
  );
  render(<App />);
  const shared = within(
    await screen.findByRole("region", { name: "가로 미리보기" })
  );
  expect(await shared.findByText(expected)).toBeTruthy();
  expect(shared.queryByText(/떴어요/)).toBeNull();
  expect(shared.queryByRole("button", { name: "이미지로 저장" })).toBeNull();
});
