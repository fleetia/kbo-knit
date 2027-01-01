import type { AppState, ScarfColors } from "../types/game.types";
export function scarfColorsOf({
  colors: c,
  awaySame
}: Pick<AppState, "colors" | "awaySame">): ScarfColors {
  const home = {
    win: c.homeWin,
    draw: c.homeDraw,
    loss: c.homeLoss,
    cancel: c.homeCancel
  };
  return {
    home,
    away: awaySame
      ? home
      : {
          win: c.awayWin,
          draw: c.awayDraw,
          loss: c.awayLoss,
          cancel: c.awayCancel
        }
  };
}
