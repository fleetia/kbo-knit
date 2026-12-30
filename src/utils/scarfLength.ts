export function isRowGauge(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function estimateScarfLength(
  rowKeys: readonly string[],
  checked: Readonly<Record<string, boolean>>,
  rowsPer10cm?: number
): { knittedCm: number; patternCm: number } | null {
  if (!isRowGauge(rowsPer10cm)) return null;
  const knittedRows = rowKeys.reduce(
    (n, key) => n + Number(checked[key] === true),
    0
  );
  const knittedCm = Math.round((knittedRows * 10) / rowsPer10cm);
  const patternCm = Math.round((rowKeys.length * 10) / rowsPer10cm);
  return Number.isFinite(patternCm) ? { knittedCm, patternCm } : null;
}
