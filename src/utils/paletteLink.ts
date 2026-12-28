import {
  isPaletteSettings,
  paletteColorKeys,
  type PaletteSettings
} from "../cloud/validation";
import type { AppState, TeamCode } from "../types/game.types";
import { isSupportedSeason } from "./availableSeasons";
import { changeRowLayout } from "./rowProgress";

const prefix = "#palette=v1.";
const fields = [
  "season",
  "team",
  "series",
  "colors",
  "awaySame",
  "rowMode",
  "rowCount",
  "cancelRowCount"
] as const;

// Project fields individually in both directions: even a runtime object from a
// newer client must never put a personal record into the URL or the store.
export function paletteOf({
  season,
  team,
  series,
  colors,
  awaySame,
  rowMode,
  rowCount,
  cancelRowCount
}: PaletteSettings): PaletteSettings {
  const {
    homeWin,
    homeDraw,
    homeLoss,
    homeCancel,
    awayWin,
    awayDraw,
    awayLoss,
    awayCancel
  } = colors;
  return {
    season,
    team,
    series: [...series],
    colors: {
      homeWin,
      homeDraw,
      homeLoss,
      homeCancel,
      awayWin,
      awayDraw,
      awayLoss,
      awayCancel
    },
    awaySame,
    rowMode,
    rowCount,
    cancelRowCount
  };
}
export function paletteUrl(palette: PaletteSettings, href: string): string {
  const url = new URL(href);
  url.search = ""; // Do not forward unrelated query parameters.
  url.hash = prefix + encodeURIComponent(JSON.stringify(paletteOf(palette)));
  return url.href;
}
export type PaletteLink =
  | { kind: "none" }
  | { kind: "invalid" }
  | { kind: "preview"; palette: PaletteSettings };
export function readPaletteLink(hash: string): PaletteLink {
  if (!hash.startsWith("#palette=")) return { kind: "none" };
  if (!hash.startsWith(prefix) || hash.length > 2048)
    return { kind: "invalid" };
  try {
    const v: unknown = JSON.parse(
      decodeURIComponent(hash.slice(prefix.length))
    );
    if (
      !isPaletteSettings(v) ||
      !isSupportedSeason(v.season) ||
      Object.keys(v).length !== fields.length ||
      Object.keys(v.colors).length !== paletteColorKeys.length ||
      v.series.length > 3 ||
      new Set(v.series).size !== v.series.length ||
      v.rowCount < 1 ||
      v.rowCount > 10 ||
      v.cancelRowCount > 10 ||
      typeof v.rowMode !== "string"
    )
      return { kind: "invalid" };
    return { kind: "preview", palette: paletteOf(v) };
  } catch {
    return { kind: "invalid" };
  }
}
export function applyPalette(
  prev: AppState,
  palette: PaletteSettings
): AppState {
  const clean = paletteOf(palette);
  const next = changeRowLayout(prev, {
    rowMode: clean.rowMode,
    rowCount: clean.rowCount,
    cancelRowCount: clean.cancelRowCount
  });
  if (next.season === clean.season && next.team === clean.team)
    return { ...next, ...clean };
  // Preserve the outgoing team’s yarn palette when #24’s optional map exists.
  const teamPalettes = (
    next as AppState & {
      teamPalettes?: Partial<Record<TeamCode, AppState["colors"]>>;
    }
  ).teamPalettes;
  const inactive = { ...teamPalettes };
  delete inactive[clean.team];
  const checkedMap = {
    ...next.checkedMap,
    [`${next.season}-${next.team}`]: next.checked
  };
  return {
    ...next,
    ...clean,
    ...(teamPalettes
      ? { teamPalettes: { ...inactive, [next.team]: next.colors } }
      : {}),
    checkedMap,
    checked: checkedMap[`${clean.season}-${clean.team}`] ?? {}
  };
}
