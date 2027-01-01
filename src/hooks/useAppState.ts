import { useCallback, useMemo } from "react";
import type {
  AppState,
  CheckTiming,
  Game,
  RowMode,
  ScarfRow,
  ScarfColors,
  SeriesType,
  TabKey,
  TeamCode
} from "../types/game.types";
import {
  changeRowLayout,
  editVisibleRows,
  resolveRowProgress
} from "../utils/rowProgress";
import { TEAM_COLORS, TEAM_NAMES } from "../constants/teams";
import { scarfColorsOf } from "../utils/scarfColors";
import { DEFAULT_STATE } from "../constants/defaults";
import { useCloudState } from "./useCloudState";
import type { CloudSnapshot, CloudStore } from "../cloud/types";

import {
  applyOfficialGameMatches,
  scoreCorrection,
  type OfficialGameMatch
} from "../utils/officialGameProgress";

export type CheckChange = {
  count: number;
  checked: boolean;
  restore: () => boolean;
};

type AppActions = {
  toggleAttendance: (gameKey: string, matches?: OfficialGameMatch[]) => void;
  setSeason: (season: number) => void;
  setTeam: (team: TeamCode) => void;
  setAwaySame: (awaySame: boolean) => void;
  toggleSeries: (series: SeriesType) => void;
  setColor: (key: keyof AppState["colors"], value: string) => void;
  toggleChecked: (
    gameKey: string,
    allRowKeys?: string[],
    trackUndo?: boolean,
    rows?: ScarfRow[],
    matches?: OfficialGameMatch[]
  ) => CheckChange | undefined;
  setRowMode: (mode: RowMode) => void;
  setRowCount: (count: number) => void;
  setCancelRowCount: (count: number) => void;
  setActiveTab: (tab: TabKey) => void;
  setCheckTiming: (timing: CheckTiming) => void;
  setStockinetteEnabled: (enabled: boolean) => void;
  setStockinetteOddKnit: (oddKnit: boolean) => void;
  addCustomGame: (game: Game) => void;
  removeCustomGame: (gameKey: string) => void;
  reconcileOfficialGames: (matches: OfficialGameMatch[]) => string[];
  scarfColors: ScarfColors;
};

export function knittingScope(state: AppState): string {
  return JSON.stringify([
    state.season,
    state.team,
    [...state.series].sort(),
    state.rowMode,
    state.rowCount,
    state.cancelRowCount
  ]);
}

export function useAppState(): [
  AppState,
  AppActions,
  CloudSnapshot,
  CloudStore
] {
  const [cloud, store] = useCloudState();
  const rawState = cloud.state;
  const setState = store.edit;

  const state: AppState = useMemo(
    () => ({
      ...rawState,
      colors: { ...DEFAULT_STATE.colors, ...rawState.colors },
      cancelRowCount: rawState.cancelRowCount ?? DEFAULT_STATE.cancelRowCount
    }),
    [rawState]
  );

  const toggleAttendance = useCallback(
    (gameKey: string, matches: OfficialGameMatch[] = []) => {
      setState(raw => {
        const prev = applyOfficialGameMatches(raw, matches);
        const keys = new Set(prev.attendedGameKeys);
        if (keys.has(gameKey)) keys.delete(gameKey);
        else keys.add(gameKey);
        return { ...prev, attendedGameKeys: [...keys] };
      });
    },
    [setState]
  );

  const setSeason = useCallback(
    (season: number) =>
      setState(prev => {
        const prevKey = `${prev.season}-${prev.team}`;
        const nextKey = `${season}-${prev.team}`;
        const checkedMap = { ...prev.checkedMap, [prevKey]: prev.checked };
        return {
          ...prev,
          season,
          checked: checkedMap[nextKey] ?? {},
          checkedMap
        };
      }),
    [setState]
  );

  const setTeam = useCallback(
    (team: TeamCode) => {
      const tc = TEAM_COLORS[team];
      setState(prev => {
        const prevKey = `${prev.season}-${prev.team}`;
        const nextKey = `${prev.season}-${team}`;
        const checkedMap = { ...prev.checkedMap, [prevKey]: prev.checked };
        return {
          ...prev,
          team,
          colors: {
            ...prev.colors,
            homeWin: tc.win,
            homeDraw: tc.draw,
            homeLoss: tc.loss
          },
          checked: checkedMap[nextKey] ?? {},
          checkedMap
        };
      });
    },
    [setState]
  );

  const setAwaySame = useCallback(
    (awaySame: boolean) => setState(prev => ({ ...prev, awaySame })),
    [setState]
  );

  const toggleSeries = useCallback(
    (series: SeriesType) =>
      setState(prev => {
        const has = prev.series.includes(series);
        if (has && prev.series.length <= 1) return prev;
        return {
          ...prev,
          series: has
            ? prev.series.filter(s => s !== series)
            : [...prev.series, series]
        };
      }),
    [setState]
  );

  const setColor = useCallback(
    (key: keyof AppState["colors"], value: string) =>
      setState(prev => ({ ...prev, colors: { ...prev.colors, [key]: value } })),
    [setState]
  );

  const setRowMode = useCallback(
    (rowMode: RowMode) => setState(prev => changeRowLayout(prev, { rowMode })),
    [setState]
  );

  const setRowCount = useCallback(
    (rowCount: number) => setState(prev => changeRowLayout(prev, { rowCount })),
    [setState]
  );

  const setCancelRowCount = useCallback(
    (cancelRowCount: number) =>
      setState(prev => changeRowLayout(prev, { cancelRowCount })),
    [setState]
  );

  const toggleChecked = useCallback(
    (
      gameKey: string,
      allRowKeys?: string[],
      trackUndo = false,
      rows: ScarfRow[] = [],
      matches: OfficialGameMatch[] = []
    ) => {
      let change: CheckChange | undefined;
      setState(original => {
        const raw = applyOfficialGameMatches(original, matches);
        const prev = resolveRowProgress(raw, rows);
        const wasChecked = prev.checked[gameKey];

        const idx = allRowKeys?.indexOf(gameKey);
        if (idx === -1) return original;
        const keys =
          !allRowKeys || idx === undefined
            ? [gameKey]
            : wasChecked
              ? allRowKeys.slice(idx)
              : allRowKeys.slice(0, idx + 1);
        const changedKeys = keys.filter(
          key => Boolean(prev.checked[key]) === Boolean(wasChecked)
        );
        if (!changedKeys.length) return original;
        const checked = !wasChecked;
        const edit = editVisibleRows(raw, rows, changedKeys, checked);

        if (trackUndo) {
          const account = store.getSnapshot().account?.sub;
          const changedCustomGames = raw.customGames.filter(({ gameKey }) =>
            changedKeys.some(
              key =>
                key === gameKey ||
                (key.startsWith(gameKey + "-") &&
                  /^\d+$/.test(key.slice(gameKey.length + 1)))
            )
          );
          let used = false;
          const restore = () => {
            if (used || store.getSnapshot().account?.sub !== account)
              return false;
            used = true;
            let restored = false;
            setState(current => {
              if (
                knittingScope(current) !== knittingScope(prev) ||
                changedCustomGames.some(
                  g => !current.customGames.some(c => c.gameKey === g.gameKey)
                )
              )
                return current;
              const result = edit.undo(current);
              restored = result !== current;
              return result;
            });
            return restored;
          };
          change = { count: changedKeys.length, checked, restore };
        }
        return edit.next;
      });
      return change;
    },
    [setState, store]
  );

  const setActiveTab = useCallback(
    (tab: TabKey) => setState(prev => ({ ...prev, activeTab: tab })),
    [setState]
  );

  const setCheckTiming = useCallback(
    (checkTiming: CheckTiming) => setState(prev => ({ ...prev, checkTiming })),
    [setState]
  );

  const setStockinetteEnabled = useCallback(
    (stockinetteEnabled: boolean) =>
      setState(prev => ({ ...prev, stockinetteEnabled })),
    [setState]
  );

  const setStockinetteOddKnit = useCallback(
    (stockinetteOddKnit: boolean) =>
      setState(prev => ({ ...prev, stockinetteOddKnit })),
    [setState]
  );

  const addCustomGame = useCallback(
    (game: Game) =>
      setState(prev => ({
        ...prev,
        customGames: [...(prev.customGames ?? []), game]
      })),
    [setState]
  );

  const removeCustomGame = useCallback(
    (gameKey: string) =>
      setState(prev => ({
        ...prev,
        ...(prev.attendedGameKeys?.includes(gameKey) && {
          attendedGameKeys: prev.attendedGameKeys.filter(key => key !== gameKey)
        }),
        customGames: (prev.customGames ?? []).filter(g => g.gameKey !== gameKey)
      })),
    [setState]
  );

  const reconcileOfficialGames = useCallback(
    (matches: OfficialGameMatch[]) => {
      // An effect from an older render must not stamp stale local progress
      // newer than an account snapshot that is still arriving.
      const latest = store.getSnapshot();
      if (
        latest.state !== rawState ||
        latest.status !== cloud.status ||
        !["guest", "local", "synced"].includes(latest.status)
      )
        return [];
      const messages: string[] = [];
      setState(prev => {
        const next = applyOfficialGameMatches(prev, matches);
        if (next === prev) return prev;
        for (const pair of matches) {
          if (
            !prev.customGames.some(g => g.gameKey === pair.custom.gameKey) ||
            next.customGames.some(g => g.gameKey === pair.custom.gameKey)
          )
            continue;
          const team =
            prev.team === pair.custom.awayTeam
              ? prev.team
              : pair.custom.homeTeam;
          const message = scoreCorrection(pair, team, prev);
          if (message)
            messages.push(
              pair.custom.date + " · " + TEAM_NAMES[team] + " " + message
            );
        }
        return next;
      });
      return messages;
    },
    // Retry when status alone changes (e.g. offline → synced).
    [setState, store, rawState, cloud.status]
  );

  const scarfColors: ScarfColors = useMemo(() => {
    return scarfColorsOf(state);
  }, [state]);

  return [
    state,
    {
      toggleAttendance,
      setSeason,
      setTeam,
      setAwaySame,
      toggleSeries,
      setColor,
      toggleChecked,
      setRowMode,
      setRowCount,
      setCancelRowCount,
      setActiveTab,
      setCheckTiming,
      setStockinetteEnabled,
      setStockinetteOddKnit,
      addCustomGame,
      removeCustomGame,
      reconcileOfficialGames,
      scarfColors
    },
    cloud,
    store
  ];
}
