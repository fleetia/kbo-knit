import type { ScarfRow } from "../types/game.types";

type Row = Pick<ScarfRow, "gameKey" | "color">;

function hex(color: string): string {
  const s = color.trim().toLowerCase();
  return /^#[0-9a-f]{3}$/.test(s)
    ? "#" + [...s.slice(1)].map(c => c + c).join("")
    : s;
}

// A descriptive hue for screen and speech; the swatch and hex always retain
// the exact custom yarn color. No UI theme color is substituted for user data.
export function yarnColorName(color: string): string {
  const s = hex(color);
  if (!/^#[0-9a-f]{6}$/.test(s)) return color;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  if (max < 0.13) return "검정색";
  if (min > 0.91) return "흰색";
  if (d < 0.09) return "회색";
  const h =
    ((max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4) *
      60 +
      360) %
    360;
  if (h < 15 || h >= 345) return min > 0.55 ? "분홍색" : "빨간색";
  if (h < 50) return max < 0.6 ? "갈색" : "주황색";
  if (h < 70) return "노란색";
  if (h < 165) return "초록색";
  if (h < 200) return "청록색";
  if (h < 255) return max < 0.55 ? "남색" : "파란색";
  if (h < 300) return "보라색";
  return "분홍색";
}

export function rowCounterHint(rows: Row[], index: number) {
  const row = rows[index];
  if (!row) return;
  let first = index,
    end = index + 1;
  while (first > 0 && rows[first - 1].gameKey === row.gameKey) first--;
  while (end < rows.length && rows[end].gameKey === row.gameKey) end++;
  const next = rows[index + 1];
  return {
    position: index - first + 1,
    total: end - first,
    nextColor: next && hex(next.color) !== hex(row.color) ? next.color : null
  };
}
