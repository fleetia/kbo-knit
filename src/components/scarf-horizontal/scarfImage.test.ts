import { afterEach, expect, it, vi } from "vitest";
import {
  buildScarfRows,
  countResults,
  expandScarfRows
} from "../../utils/gameUtils";
import { buildLegend } from "../../utils/legendUtils";
import { saveScarf, type ScarfDetails } from "./scarfImage";

const colors = {
  home: { win: "#123456", draw: "#dddddd", loss: "#555555", cancel: "#cccccc" },
  away: { win: "#000000", draw: "#eeeeee", loss: "#abcdef", cancel: "#ffffff" }
};
const games = buildScarfRows(
  [
    {
      gameKey: "one",
      date: "2025-04-01",
      homeTeam: "LG",
      awayTeam: "KT",
      homeScore: 3,
      awayScore: 1,
      seriesType: "REGULAR_SEASON"
    },
    {
      gameKey: "two",
      date: "2025-04-02",
      homeTeam: "KT",
      awayTeam: "LG",
      homeScore: 1,
      awayScore: 0,
      seriesType: "REGULAR_SEASON"
    }
  ],
  "LG",
  colors
);
const details: ScarfDetails = {
  season: 2025,
  team: "LG",
  series: ["REGULAR_SEASON"],
  rows: expandScarfRows(games, "perScore", 1),
  record: countResults(games)
};
const legend = buildLegend(colors, false);

function mockBrowser(canShare: boolean, touch = true) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: touch }))
  );
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { canShare: () => canShare, share });
  const stripes: string[] = [];
  const ctx = {
    fillStyle: "",
    fillText: vi.fn(),
    strokeRect: vi.fn(),
    fillRect(_x: number, _y: number, _w: number, h: number) {
      if (h === 220 || h === 80) stripes.push(this.fillStyle);
    }
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
    "data:image/png;base64,iVBORw=="
  );
  const download = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
  return { share, download, stripes, ctx };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("downloads all expanded rows but counts each game once", async () => {
  const { share, download, stripes, ctx } = mockBrowser(false);
  await saveScarf(details, legend);
  expect(stripes).toEqual(["#123456", "#123456", "#123456", "#abcdef"]);
  expect(ctx.fillText.mock.calls.map(([label]) => label)).toEqual([
    "2025  LG 트윈스",
    "정규",
    "2경기  ·  1승 0무 1패  ·  4단",
    ...legend.map(item => item.label)
  ]);
  expect(share).not.toHaveBeenCalled();
  expect(download).toHaveBeenCalledOnce();
  expect(download.mock.contexts[0]).toMatchObject({
    download: "kbo-knit-2025-LG.png"
  });
});

it("downloads on desktop even if file sharing is supported", async () => {
  const { share, download } = mockBrowser(true, false);
  await saveScarf(details, legend);
  expect(share).not.toHaveBeenCalled();
  expect(download).toHaveBeenCalledOnce();
});

it("shares a PNG file without starting a second download", async () => {
  const { share, download } = mockBrowser(true);
  await saveScarf(details, legend);
  expect(share).toHaveBeenCalledWith({
    files: [
      expect.objectContaining({
        name: "kbo-knit-2025-LG.png",
        type: "image/png"
      })
    ]
  });
  expect(download).not.toHaveBeenCalled();
});

it("respects cancellation and only falls back on an actual sharing failure", async () => {
  const { share, download } = mockBrowser(true);
  share
    .mockRejectedValueOnce(new DOMException("Cancelled", "AbortError"))
    .mockRejectedValueOnce(new Error("Unavailable"));
  await saveScarf(details, legend);
  expect(download).not.toHaveBeenCalled();
  await saveScarf(details, legend);
  expect(download).toHaveBeenCalledOnce();
});

it("adds a game attendance count beside the record only when nonzero", async () => {
  const { ctx } = mockBrowser(false);
  await saveScarf({ ...details, attendedCount: 0 }, legend);
  expect(
    ctx.fillText.mock.calls.some(([label]) => label.includes("직관"))
  ).toBe(false);
  await saveScarf({ ...details, attendedCount: 1 }, legend);
  expect(ctx.fillText).toHaveBeenCalledWith(
    "2경기  ·  1승 0무 1패  ·  직관 1경기  ·  4단",
    60,
    145
  );
});
