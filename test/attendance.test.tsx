import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "../src/App";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("marks each game separately from row checks and keeps attendance across tabs, reload and team perspectives", async () => {
  const games = [
    { gameKey: "one", date: "2026-04-01", awayScore: 2, homeScore: 5 },
    { gameKey: "two", date: "2026-04-01", awayScore: 3, homeScore: 1 },
    {
      gameKey: "three",
      date: "2026-04-02",
      awayScore: null,
      homeScore: null,
      status: "cancelled"
    }
  ].map(game => ({
    ...game,
    homeTeam: "HANWHA",
    awayTeam: "LG",
    seriesType: "REGULAR_SEASON"
  }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.startsWith("/data/")
        ? Response.json({ season: 2026, games })
        : new Response(null, { status: 401 })
    )
  );
  localStorage.setItem(
    "kbo-knit",
    JSON.stringify({
      season: 2026,
      rowCount: 2,
      cancelRowCount: 1,
      activeTab: "guide"
    })
  );
  const app = render(<App />);
  const btns = await screen.findAllByRole("button", { name: / 직관$/ });
  expect(btns).toHaveLength(3);
  const checks = screen.getAllByRole<HTMLInputElement>("checkbox", {
    name: /^(?!남은 단만$)/
  });
  expect(checks).toHaveLength(5);
  fireEvent.click(btns[0]);
  fireEvent.click(btns[2]);
  expect(checks.every(input => !input.checked)).toBe(true);
  expect(btns.map(b => b.getAttribute("aria-pressed"))).toEqual([
    "true",
    "false",
    "true"
  ]);
  expect(screen.getByText("직관 2경기 · 1승 0패 · 취소 1")).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "목도리 패턴" }));
  expect(screen.getAllByRole("button", { name: /단,.*직관/ })).toHaveLength(3);
  fireEvent.click(screen.getByRole("tab", { name: "단수 카운터" }));
  expect(screen.getByText("직관한 경기예요")).toBeTruthy();
  const plus = screen.getAllByRole("button", { name: "다음 단" }).at(-1)!;
  const marker = screen.getByText("직관한 경기예요");
  expect(
    plus.compareDocumentPosition(marker) & Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy();
  fireEvent.click(plus);
  fireEvent.click(plus);
  expect(marker.closest('[aria-hidden="true"]')).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "이전 단" }));
  fireEvent.click(screen.getByRole("button", { name: "이전 단" }));
  expect(marker.closest('[aria-hidden="true"]')).toBeNull();
  app.unmount();
  render(<App />);
  expect(await screen.findByText("직관한 경기예요")).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "옵션" }));
  fireEvent.change(screen.getByRole("combobox", { name: "팀 선택" }), {
    target: { value: "LG" }
  });
  expect(screen.getByText("직관 2경기 · 0승 1패 · 취소 1")).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: "뜨개 가이드" }));
  const toggles = screen.getAllByRole("button", {
    name: / 직관$/,
    pressed: true
  });
  toggles.forEach(b => fireEvent.click(b));
  expect(screen.queryByText(/^직관 2경기/)).toBeNull();
  expect(
    screen
      .getAllByRole<HTMLInputElement>("checkbox", { name: /^(?!남은 단만$)/ })
      .every(input => !input.checked)
  ).toBe(true);
});
