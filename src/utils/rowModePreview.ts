import type {
  Game,
  RowMode,
  ScarfRow,
  SeriesType,
  TeamCode,
  Venue
} from "../types/game.types";
import { matchesVenue } from "./venue";
import { expandScarfRows } from "./gameUtils";

export const rowModes: readonly RowMode[] = [
  "perGame",
  "perScore",
  "perOpScore",
  "perDiff"
];

export function previewRowModes(
  rows: ScarfRow[],
  count: number,
  cancelCount: number
) {
  const hasResult = rows.some(row => row.result !== "cancel");
  return rowModes.map(mode => ({
    mode,
    total: hasResult
      ? expandScarfRows(rows, mode, count, cancelCount).length
      : null
  }));
}

type PreviewPeriod = "beforeOpening" | "inProgress" | "other";

export function rowModePreviewPeriod({
  season,
  today,
  games,
  team,
  venue,
  series,
  remainingRegular,
  unpublished
}: {
  season: number;
  today: string;
  games: readonly Game[];
  team: TeamCode;
  venue: Venue;
  series: readonly SeriesType[];
  remainingRegular: number;
  unpublished: boolean;
}): PreviewPeriod {
  if (season !== Number(today.slice(0, 4))) return "other";
  const pending = (g: Game) =>
    !g.status && g.homeScore === null && g.awayScore === null;
  // Opening is a season-wide fact, not a consequence of filtering out results.
  const beforeOpening = games.length
    ? games.every(g => g.date >= today && pending(g))
    : unpublished && today.slice(5, 7) < "03";
  if (beforeOpening) return "beforeOpening";
  const hasPendingSelected = games.some(
    g =>
      g.seriesType !== "REGULAR_SEASON" &&
      pending(g) &&
      series.includes(g.seriesType) &&
      matchesVenue(g, team, venue)
  );
  return (series.includes("REGULAR_SEASON") && remainingRegular > 0) ||
    hasPendingSelected
    ? "inProgress"
    : "other";
}

const numberFormat = new Intl.NumberFormat("ko-KR");
export function formatPreviewTotal(
  total: number | null,
  period: PreviewPeriod,
  loadFailed = false
) {
  if (loadFailed) return "경기 데이터 확인 필요";
  if (total === null)
    return period === "beforeOpening"
      ? "개막 후 보여요"
      : "고른 경기 중 끝난 경기가 없어요";
  return (
    (period === "inProgress" ? "지금까지 " : "") +
    numberFormat.format(total) +
    "단"
  );
}
