import type { AppState } from "../types/game.types";

import { defaultSeason, koreaDate } from "../utils/seasonCalendar";

export const CURRENT_YEAR = Number(koreaDate().slice(0, 4));

export const DEFAULT_STATE: AppState = {
  season: defaultSeason(),
  team: "HANWHA",
  awaySame: true,
  series: ["REGULAR_SEASON"],
  colors: {
    homeWin: "#FF6600",
    homeDraw: "#aab7b8",
    homeLoss: "#000000",
    homeCancel: "#7f8c8d",
    awayWin: "#2e86c1",
    awayDraw: "#d5dbdb",
    awayLoss: "#e74c3c",
    awayCancel: "#bdc3c7"
  },
  checked: {},
  rowMode: "perGame",
  rowCount: 1,
  cancelRowCount: 0,
  customGames: []
};

export const STORAGE_KEY = "kbo-knit";
