import type { ScarfColors, ScarfRow } from "../types/game.types";

export type LegendItem = {
  label: string;
  color: string;
};

export function buildLegend(
  colors: ScarfColors,
  awaySame: boolean,
  showCancel: boolean = false
): LegendItem[] {
  const prefix = awaySame ? "" : "홈 ";
  const homeItems: LegendItem[] = [
    { label: `${prefix}승`, color: colors.home.win },
    { label: `${prefix}무`, color: colors.home.draw },
    { label: `${prefix}패`, color: colors.home.loss }
  ];
  if (showCancel) {
    homeItems.push({
      label: `${prefix}취소`,
      color: colors.home.cancel
    });
  }

  const awayItems: LegendItem[] = [
    { label: "원정 승", color: colors.away.win },
    { label: "원정 무", color: colors.away.draw },
    { label: "원정 패", color: colors.away.loss }
  ];
  if (showCancel) {
    awayItems.push({ label: "원정 취소", color: colors.away.cancel });
  }

  return awaySame ? homeItems : [...homeItems, ...awayItems];
}

export type YarnLegendItem = LegendItem & { total: number; remaining: number };

// Color inputs normally supply six-digit hex. Treat equivalent short hex and
// case differences as the same yarn, without guessing names or yardage.
function colorKey(color: string): string {
  const key = color.trim().toLowerCase();
  return /^#[0-9a-f]{3}$/.test(key)
    ? "#" + [...key.slice(1)].map(c => c + c).join("")
    : key;
}

export function countLegendRows(
  legend: LegendItem[],
  rows: Pick<ScarfRow, "color" | "rowKey">[],
  checked: Record<string, boolean>
): YarnLegendItem[] {
  const groups = new Map<string, YarnLegendItem>();
  for (const { color, label } of legend) {
    const key = colorKey(color);
    const group = groups.get(key);
    if (group) group.label += ` / ${label}`;
    else groups.set(key, { color, label, total: 0, remaining: 0 });
  }
  for (const row of rows) {
    const group = groups.get(colorKey(row.color));
    if (!group) continue;
    group.total++;
    if (!checked[row.rowKey]) group.remaining++;
  }
  return [...groups.values()];
}
