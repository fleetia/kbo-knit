import { seasonChoices } from "../src/utils/availableSeasons";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { DEFAULT_STATE } from "../src/constants/defaults";
import { localKey } from "../src/cloud/storage";
import { paletteUrl, readPaletteLink } from "../src/utils/paletteLink";
import type { Game } from "../src/types/game.types";
const games: Game[] = [
  {
    date: "2026-04-07",
    gameKey: "fixture",
    homeTeam: "LG",
    awayTeam: "HANWHA",
    seriesType: "REGULAR_SEASON",
    homeScore: 2,
    awayScore: 1
  }
];
const state = {
  ...DEFAULT_STATE,
  season: 2026,
  activeTab: "guide",
  checked: { fixture: true }
};
const hash = new URL(
  paletteUrl({ ...state, team: "LG", rowCount: 3 }, "https://example.org/")
).hash;
function setup() {
  localStorage.setItem("kbo-knit", JSON.stringify(state));
  const remote = vi.fn(async (url: string) =>
    url.startsWith("/data/")
      ? Response.json({ games })
      : Response.json({}, { status: 401 })
  );
  vi.stubGlobal("fetch", remote);
  history.replaceState(null, "", "/?local=1" + hash);
  return remote;
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
  localStorage.clear();
});
it("actually shows the palette with no guest migration, cloud calls or local writes; return discards it", async () => {
  const remote = setup(),
    write = vi.spyOn(Storage.prototype, "setItem");
  render(<App />);
  expect(
    await screen.findByRole("heading", { name: "2026 · LG 트윈스" })
  ).toBeTruthy();
  await waitFor(() =>
    expect(screen.queryByText("패턴을 불러오는 중이에요.")).toBeNull()
  );
  expect(write).not.toHaveBeenCalled();
  expect(remote.mock.calls.every(([u]) => u.startsWith("/data/"))).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "내 설정으로 돌아가기" }));
  expect(location.hash).toBe("");
  expect(location.search).toBe("?local=1");
  expect(
    (await screen.findAllByRole<HTMLInputElement>("checkbox"))[0].checked
  ).toBe(true);
  expect(localStorage.getItem(localKey(null))).toBeNull();
});
it("applies after confirmation using the recipient's saved progress and copies only the public recipe", async () => {
  setup();
  const clipboard = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue(undefined);
  render(<App />);
  const accept = await screen.findByRole<HTMLButtonElement>("button", {
    name: "이 배색으로 뜨기"
  });
  await waitFor(() => expect(accept.disabled).toBe(false));
  fireEvent.click(accept);
  const saved = () =>
    JSON.parse(localStorage.getItem(localKey(null)) ?? "null")?.state;
  await waitFor(() => expect(saved()?.team).toBe("LG"));
  expect(location.hash).toBe("");
  expect(saved().pendingRows["2026-HANWHA"][0].keys).toEqual(["fixture"]);
  const copy = await screen.findByRole("button", { name: "배색 링크 복사" });
  fireEvent.click(copy);
  await screen.findByText("링크를 복사했어요.");
  const [address] = clipboard.mock.calls[0];
  expect(readPaletteLink(new URL(address).hash)).toMatchObject({
    kind: "preview",
    palette: { team: "LG", rowCount: 3 }
  });
  expect(decodeURIComponent(address)).not.toMatch(
    /fixture|local=|checked|customGames/
  );
});

it("blocks consent until the linked season data arrives and never writes when it fails", async () => {
  setup();
  let respond!: (response: Response) => void;
  const data = new Promise<Response>(resolve => {
    respond = resolve;
  });
  const remote = vi.fn(async (url: string) =>
    url.startsWith("/data/seasons.json") ? Response.json([2026]) : data
  );
  vi.stubGlobal("fetch", remote);
  const write = vi.spyOn(Storage.prototype, "setItem");
  render(<App />);
  const accept = await screen.findByRole<HTMLButtonElement>("button", {
    name: "이 배색으로 뜨기"
  });
  expect(accept.disabled).toBe(true);
  fireEvent.click(accept);
  respond(Response.json({}, { status: 503 }));
  await screen.findByText("2026년 데이터가 없습니다");
  expect(accept.disabled).toBe(true);
  fireEvent.click(accept);
  expect(location.hash).toBe(hash);
  expect(write).not.toHaveBeenCalled();
  expect(remote.mock.calls.every(([url]) => url.startsWith("/data/"))).toBe(
    true
  );
});
it("shares the runtime season list, rejecting unlisted next year without fetching its game file", async () => {
  setup();
  const nextYear = DEFAULT_STATE.season + 1;
  history.replaceState(
    null,
    "",
    new URL(paletteUrl({ ...state, season: nextYear }, "https://example.org/"))
      .hash
  );
  const remote = vi.fn(async () => Response.json([2025, 2026, 1982, 9999]));
  vi.stubGlobal("fetch", remote);
  render(<App />);
  await screen.findByRole("alert");
  expect(screen.queryByRole("button", { name: "이 배색으로 뜨기" })).toBeNull();
  expect(remote.mock.calls).toHaveLength(1);
});

it("always includes the current season even before its file is available", () => {
  expect(seasonChoices(2027, [2025, 2026])).toEqual([2027, 2026, 2025]);
  expect(seasonChoices(2027, [2026, 2028, 9999])).toEqual([
    2028, 2027, 2026, 2025
  ]);
});
