import type {
  AppState,
  Game,
  PendingRows,
  RowLayout,
  TeamCode
} from "../types/game.types";
import {
  getGameResult,
  getMatchupKey,
  getRowRepeat,
  getOfficialResults
} from "./gameUtils";

export type OfficialGameMatch = { custom: Game; official: Game };
const sameScore = (a: Game, b: Game) =>
  a.status === b.status &&
  a.awayScore === b.awayScore &&
  a.homeScore === b.homeScore;

// Reserve exact scores first so an earlier typo cannot steal a doubleheader's exact match.
export function matchOfficialGames(
  customGames: Game[],
  officialGames: Game[],
  claimed: readonly string[] = []
): OfficialGameMatch[] {
  if (!customGames.length || !officialGames.length) return [];
  const reserved = new Set(claimed);
  const available = getOfficialResults(officialGames).filter(
    g => !reserved.has(g.gameKey)
  );
  const matched = new Set<string>(),
    used = new Set<string>();
  const pairs: OfficialGameMatch[] = [];
  for (const exactOnly of [true, false]) {
    for (const custom of customGames) {
      if (matched.has(custom.gameKey)) continue;
      const official = available.find(
        g =>
          !used.has(g.gameKey) &&
          getMatchupKey(g) === getMatchupKey(custom) &&
          (!exactOnly || sameScore(g, custom))
      );
      if (!official) continue;
      pairs.push({ custom, official });
      matched.add(custom.gameKey);
      used.add(official.gameKey);
    }
  }
  return pairs;
}

function size(game: Game, team: TeamCode, layout: RowLayout) {
  const { result, myScore, opScore } = getGameResult(game, team);
  return getRowRepeat(
    { result, score: myScore + ":" + opScore },
    layout.rowMode,
    layout.rowCount,
    layout.cancelRowCount
  );
}
function belongs(key: string, gameKey: string) {
  return (
    key === gameKey ||
    (key.startsWith(gameKey + "-") &&
      /^(0|[1-9]\d*)$/.test(key.slice(gameKey.length + 1)))
  );
}
function reencode(
  keys: string[],
  match: OfficialGameMatch,
  team: TeamCode,
  layout: RowLayout
): PendingRows | undefined {
  if (!keys.length) return;
  const { custom, official } = match;
  const before = size(custom, team, layout);
  const indices = new Set(
    keys
      .filter(k => k !== custom.gameKey)
      .map(k => Number(k.slice(custom.gameKey.length + 1)))
  );
  // An unindexed legacy key was recorded when that game produced one row.
  const full =
    keys.includes(custom.gameKey) ||
    (before > 1 &&
      Array.from(indices).filter(i => i < before).length === before);
  // Hidden cancelled games have no row keys. Keep a source layout until shown again.
  const after = size(official, team, layout);
  const n = after || Math.max(before, indices.size, 1);
  const target = after ? layout : { ...layout, cancelRowCount: n };
  const count = full ? n : Math.min(indices.size, n);
  if (!count) return;
  return {
    keys: Array.from({ length: count }, (_, i) =>
      n === 1 ? official.gameKey : official.gameKey + "-" + i
    ),
    layouts: [target]
  };
}

// One store transaction for replacement, the active team's checks, both saved
// team views, and their deferred row layouts. User-initiated delete never calls this.
export function applyOfficialGameMatches(
  state: AppState,
  matches: OfficialGameMatch[]
): AppState {
  const active = new Set(state.customGames.map(g => g.gameKey));
  const applied = matches.filter(
    ({ custom, official }) =>
      active.has(custom.gameKey) &&
      !state.claimedOfficialGames?.includes(official.gameKey)
  );
  if (!applied.length) return state;
  const checkedMap = { ...state.checkedMap },
    pendingRows = { ...state.pendingRows };
  const selected = state.season + "-" + state.team;
  let checked = state.checked;
  const layout = {
    rowMode: state.rowMode,
    rowCount: state.rowCount,
    cancelRowCount: state.cancelRowCount
  };
  for (const pair of applied) {
    for (const team of [pair.custom.homeTeam, pair.custom.awayTeam]) {
      const scope = pair.custom.date.slice(0, 4) + "-" + team;
      const original = scope === selected ? checked : checkedMap[scope];
      const deferred = pendingRows[scope] ?? [];
      if (!original && !deferred.length) continue;
      const next = { ...original };
      const pending: PendingRows[] = [];
      const key = pair.custom.gameKey;
      for (const batch of deferred) {
        const ours = batch.keys.filter(k => belongs(k, key));
        if (!ours.length) {
          pending.push(batch);
          continue;
        }
        const rest = batch.keys.filter(k => !belongs(k, key));
        if (rest.length) pending.push({ ...batch, keys: rest });
        const transformed = reencode(ours, pair, team, batch.layouts[0]);
        if (transformed) pending.push(transformed);
      }
      const own = Object.keys(next).filter(k => belongs(k, key));
      const direct = reencode(
        own.filter(k => next[k]),
        pair,
        team,
        layout
      );
      for (const k of own) delete next[k];
      if (direct) {
        if (size(pair.official, team, layout) === 0) pending.push(direct);
        else for (const k of direct.keys) next[k] = true;
      }
      if (scope === selected) checked = next;
      if (original) checkedMap[scope] = next;
      if (pending.length) pendingRows[scope] = pending;
      else delete pendingRows[scope];
    }
  }
  const replacement = new Map(
    applied.map(p => [p.custom.gameKey, p.official.gameKey])
  );
  return {
    ...state,
    checked,
    checkedMap,
    pendingRows,
    ...(state.attendedGameKeys?.some(key => replacement.has(key)) && {
      attendedGameKeys: [
        ...new Set(
          state.attendedGameKeys.map(key => replacement.get(key) ?? key)
        )
      ]
    }),
    customGames: state.customGames.filter(g => !replacement.has(g.gameKey)),
    claimedOfficialGames: [
      ...(state.claimedOfficialGames ?? []),
      ...applied.map(p => p.official.gameKey)
    ]
  };
}

export function getScarfColors(state: Pick<AppState, "colors" | "awaySame">) {
  const { colors, awaySame } = state;
  const home = {
    win: colors.homeWin,
    draw: colors.homeDraw,
    loss: colors.homeLoss,
    cancel: colors.homeCancel
  };
  return {
    home,
    away: awaySame
      ? home
      : {
          win: colors.awayWin,
          draw: colors.awayDraw,
          loss: colors.awayLoss,
          cancel: colors.awayCancel
        }
  };
}

export function scoreCorrection(
  { custom, official }: OfficialGameMatch,
  team: TeamCode,
  state: AppState
) {
  if (sameScore(custom, official)) return;
  const colors = getScarfColors(state);
  const yarn = (g: Game) => {
    const { isHome, result } = getGameResult(g, team);
    return (isHome ? colors.home : colors.away)[result].toLowerCase();
  };
  if (
    size(custom, team, state) === size(official, team, state) &&
    yarn(custom) === yarn(official)
  )
    return;
  const format = (g: Game) => {
    const r = getGameResult(g, team);
    return r.result === "cancel" ? "취소" : r.myScore + ":" + r.opScore;
  };
  return "공식 결과가 달라요: " + format(custom) + " → " + format(official);
}
