import type { RowMode } from "../types/game.types";

export type HorizontalRemainder = ReturnType<typeof horizontalRemainder>;

export function horizontalRemainder(
  games: number,
  played: number,
  regularPlayedRows: number,
  mode: RowMode,
  rowCount: number
) {
  const estimated = mode !== "perGame";
  const unknown = games > 0 && estimated && played === 0;
  const rows = !estimated
    ? games * rowCount
    : played === 0
      ? 0
      : Math.round((games * regularPlayedRows) / played);
  return { games, rows, estimated, unknown };
}
