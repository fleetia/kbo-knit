import type { AppState } from "../types/game.types";

type Colors = AppState["colors"];
type Key = keyof Colors;
type Lab = [number, number, number];
export const LABELS = {
  homeWin: "홈 승",
  homeDraw: "홈 무",
  homeLoss: "홈 패",
  homeCancel: "홈 취소",
  awayWin: "원정 승",
  awayDraw: "원정 무",
  awayLoss: "원정 패",
  awayCancel: "원정 취소"
} satisfies Record<Key, string>;

export const WARNING_DELTA = 18;
const YARNS = [
  "#F4CE48",
  "#3B1459",
  "#148556",
  "#A56A36",
  "#4676DB",
  "#C055AF",
  "#12333A",
  "#FAF5D9",
  "#59CFBD",
  "#842E11",
  "#F09EA4",
  "#777631"
] as const;
const rad = Math.PI / 180;
function lab(hex: string): Lab {
  const [r, g, b] = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  // D65 reference white; sRGB transfer function above is applied before XYZ.
  const f = (v: number) =>
    v > (6 / 29) ** 3 ? Math.cbrt(v) : v / (3 * (6 / 29) ** 2) + 4 / 29;
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

// CIEDE2000, standard reference conditions kL = kC = kH = 1.
export function deltaE([l, a, b]: Lab, [m, c, d]: Lab) {
  const avgC = (Math.hypot(a, b) + Math.hypot(c, d)) / 2;
  const ratio = (v: number) => Math.sqrt(v ** 7 / (v ** 7 + 25 ** 7));
  const scale = 1 + (1 - ratio(avgC)) / 2;
  const u = Math.hypot(scale * a, b),
    v = Math.hypot(scale * c, d);
  const hue = (x: number, y: number) => (Math.atan2(y, x) / rad + 360) % 360;
  const h = hue(scale * a, b),
    k = hue(scale * c, d),
    diff = k - h;
  const dh =
    u * v === 0
      ? 0
      : Math.abs(diff) <= 180
        ? diff
        : diff > 180
          ? diff - 360
          : diff + 360;
  const H =
    u * v === 0
      ? h + k
      : Math.abs(diff) <= 180
        ? (h + k) / 2
        : (h + k + (h + k < 360 ? 360 : -360)) / 2;
  const L = (l + m) / 2,
    C = (u + v) / 2;
  const cos = (x: number) => Math.cos(x * rad);
  const t =
    1 -
    0.17 * cos(H - 30) +
    0.24 * cos(2 * H) +
    0.32 * cos(3 * H + 6) -
    0.2 * cos(4 * H - 63);
  const dl =
    (m - l) / (1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2));
  const dc = (v - u) / (1 + 0.045 * C);
  const hh =
    (2 * Math.sqrt(u * v) * Math.sin((dh * rad) / 2)) / (1 + 0.015 * C * t);
  const rt =
    -2 * ratio(C) * Math.sin(60 * Math.exp(-(((H - 275) / 25) ** 2)) * rad);
  return Math.sqrt(dl * dl + dc * dc + hh * hh + rt * dc * hh);
}

const result = (k: Key) => k.replace(/^(home|away)/, "");
export function yarnFeedback(
  colors: Colors,
  awaySame: boolean,
  cancelRows: number
) {
  const keys = (Object.keys(LABELS) as Key[]).filter(
    k =>
      (!awaySame || k.startsWith("home")) &&
      (cancelRows > 0 || result(k) !== "Cancel") &&
      /^#[\da-f]{6}$/i.test(colors[k])
  );
  const labs = new Map(keys.map(k => [k, lab(colors[k])]));
  const pairs = keys
    .flatMap((left, i) =>
      keys
        .slice(i + 1)
        .filter(right => result(left) !== result(right))
        .map(right => ({
          left,
          right,
          distance: deltaE(labs.get(left)!, labs.get(right)!)
        }))
        .filter(pair => pair.distance < WARNING_DELTA)
    )
    .sort((a, b) => a.distance - b.distance);
  function suggest(target: Key) {
    const others = keys.filter(k => result(k) !== result(target));
    const choices = YARNS.map(hex => ({
      hex,
      score: Math.min(...others.map(k => deltaE(lab(hex), labs.get(k)!)))
    }))
      .filter(
        item =>
          item.score >= WARNING_DELTA &&
          item.hex.toLowerCase() !== colors[target].toLowerCase()
      )
      .sort((a, b) => b.score - a.score);
    const preferred = choices.filter(item =>
      keys.every(
        k =>
          k === target || deltaE(lab(item.hex), labs.get(k)!) >= WARNING_DELTA
      )
    );
    // Prefer distinct home/away shades when there are enough options.
    // Otherwise fill only the missing slots from the previous safe ranking.
    const selected =
      preferred.length >= 2
        ? preferred
        : [...preferred, ...choices.filter(item => !preferred.includes(item))];
    return selected.slice(0, 3).map(item => item.hex);
  }
  return { pairs, suggest };
}
