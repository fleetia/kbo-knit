import { CURRENT_YEAR } from "../constants/defaults";
export const START_YEAR = 2025;
export const isSupportedSeason = (year: unknown): year is number =>
  typeof year === "number" &&
  Number.isInteger(year) &&
  year >= START_YEAR &&
  year <= CURRENT_YEAR + 1;
export function seasonChoices(
  currentYear: number,
  available: readonly number[]
): number[] {
  const selectable = available.filter(
    year =>
      Number.isInteger(year) && year >= START_YEAR && year <= currentYear + 1
  );
  for (let year = START_YEAR; year <= currentYear; year++)
    selectable.push(year);
  return [...new Set(selectable)].sort((a, b) => b - a);
}

export const bundledSeasons = seasonChoices(
  CURRENT_YEAR,
  Object.keys(import.meta.glob("../../data/[0-9][0-9][0-9][0-9].json")).map(
    path => Number(path.slice(-9, -5))
  )
);
