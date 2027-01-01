import { TEAM_NAMES } from "../../constants/teams";
import type {
  ScarfRow,
  SeriesType,
  TeamCode,
  Venue
} from "../../types/game.types";
import type { countResults } from "../../utils/gameUtils";
import type { LegendItem } from "../../utils/legendUtils";

import { venueSuffix } from "../../utils/venue";

export type ScarfDetails = {
  venue?: Venue;
  season: number;
  team: TeamCode;
  series: SeriesType[];
  rows: ScarfRow[];
  record: ReturnType<typeof countResults>;
  attendedCount?: number;
};

const seriesNames: Record<SeriesType, string> = {
  PRESEASON: "시범",
  REGULAR_SEASON: "정규",
  POSTSEASON: "포스트"
};

function drawScarf(
  {
    season,
    team,
    venue,
    series,
    rows,
    record,
    attendedCount = 0
  }: ScarfDetails,
  legend: LegendItem[]
) {
  const canvas = document.createElement("canvas");
  // Wrap long score-based patterns instead of losing thin stripes to rounding.
  const width = 1440;
  const bands = Math.ceil(rows.length / width);
  const perBand = Math.ceil(rows.length / bands);
  const height = bands === 1 ? 220 : 80;
  const legendTop = 200 + bands * (height + 20);
  const columns = legend.length > 4 ? legend.length / 2 : legend.length;
  canvas.width = width + 120;
  canvas.height = legendTop + Math.ceil(legend.length / columns) * 60 + 40;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  ctx.fillStyle = "#faf9f6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#202124";
  ctx.font = "bold 54px sans-serif";
  ctx.fillText(`${season}  ${TEAM_NAMES[team]}${venueSuffix(venue)}`, 60, 83);
  ctx.textAlign = "right";
  ctx.font = "34px sans-serif";
  ctx.fillText(series.map(s => seriesNames[s]).join(" · "), width + 60, 82);
  ctx.textAlign = "left";
  const { wins, draws, losses, cancels } = record;
  const cancelled = cancels ? `  ·  취소 ${cancels}` : "";
  ctx.fillText(
    `${wins + draws + losses}경기  ·  ${wins}승 ${draws}무 ${losses}패${cancelled}${attendedCount > 0 ? `  ·  직관 ${attendedCount}경기` : ""}  ·  ${rows.length}단`,
    60,
    145
  );

  ctx.strokeStyle = "#b5b5b5";
  const edge = (i: number) => Math.round((i * width) / perBand);
  for (let b = 0; b < bands; b++) {
    const y = 190 + b * (height + 20);
    const start = b * perBand;
    const count = Math.min(perBand, rows.length - start);
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = rows[start + i].color;
      ctx.fillRect(60 + edge(i), y, edge(i + 1) - edge(i), height);
    }
    ctx.strokeRect(59.5, y - 0.5, edge(count) + 1, height + 1);
  }

  ctx.font = "32px sans-serif";
  legend.forEach(({ color, label }, i) => {
    const x = 60 + (i % columns) * (width / columns);
    const y = legendTop + Math.floor(i / columns) * 60;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 34, 34);
    ctx.strokeRect(x, y, 34, 34);
    ctx.fillStyle = "#202124";
    ctx.fillText(label, x + 50, y + 28);
  });
  return canvas;
}

export async function saveScarf(details: ScarfDetails, legend: LegendItem[]) {
  const name = `kbo-knit-${details.season}-${details.team}${details.venue && details.venue !== "all" ? "-" + details.venue : ""}.png`;
  const canvas = drawScarf(details, legend);
  // Keep file sharing within the original tap's transient user activation.
  const url = canvas.toDataURL("image/png");
  if (!url.startsWith("data:image/png;base64,"))
    throw new Error("PNG unavailable");
  if (
    window.matchMedia("(hover: none)").matches &&
    navigator.share &&
    navigator.canShare &&
    typeof File !== "undefined"
  ) {
    try {
      const bytes = Uint8Array.from(atob(url.split(",")[1]), c =>
        c.charCodeAt(0)
      );
      const files = [new File([bytes], name, { type: "image/png" })];
      if (navigator.canShare({ files })) {
        await navigator.share({ files });
        return;
      }
    } catch (error) {
      // A dismissed share sheet is not a request to start a download.
      if (error instanceof Error && error.name === "AbortError") return;
    }
  }
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
}
