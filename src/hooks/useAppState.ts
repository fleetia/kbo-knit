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
import { changeRowLayout, resolveRowProgress } from "../utils/rowProgress";
import { TEAM_COLORS } from "../constants/teams";
import { DEFAULT_STATE } from "../constants/defaults";
import { useCloudState } from "./useCloudState";
import type { CloudSnapshot, CloudStore } from "../cloud/types";

export type CheckChange = {
  count: number;
  checked: boolean;
  restore: () => boolean;
};

type AppActions = {
  setSeason: (season: number) => void;
  setTeam: (team: TeamCode) => void;
  setAwaySame: (awaySame: boolean) => void;
  toggleSeries: (series: SeriesType) => void;
  setColor: (key: keyof AppState["colors"], value: string) => void;
  toggleChecked: (
    gameKey: string,
    allRowKeys?: string[],
    trackUndo?: boolean,
    rows?: ScarfRow[]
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
      rows: ScarfRow[] = []
    ) => {
      let change: CheckChange | undefined;
      setState(raw => {
        const prev = resolveRowProgress(raw, rows);
        const wasChecked = prev.checked[gameKey];

        if (!allRowKeys) {
          const checked = wasChecked
            ? Object.fromEntries(
                Object.entries(prev.checked).filter(([k]) => k !== gameKey)
              )
            : { ...prev.checked, [gameKey]: true };
          return { ...prev, checked };
        }

        const idx = allRowKeys.indexOf(gameKey);
        if (idx === -1) return prev;

        const keysToToggle = new Set(
          wasChecked ? allRowKeys.slice(idx) : allRowKeys.slice(0, idx + 1)
        );
        const checked = wasChecked
          ? Object.fromEntries(
              Object.entries(prev.checked).filter(([k]) => !keysToToggle.has(k))
            )
          : {
              ...prev.checked,
              ...Object.fromEntries([...keysToToggle].map(k => [k, true]))
            };

        if (trackUndo) {
          const changedKeys = [...keysToToggle].filter(
            key => Boolean(prev.checked[key]) !== Boolean(checked[key])
          );
          const account = store.getSnapshot().account?.sub;
          let used = false;
          const restore = () => {
            if (used || store.getSnapshot().account?.sub !== account)
              return false;
            used = true;
            let restored = false;
            setState(current => {
              if (
                knittingScope(current) !== knittingScope(prev) ||
                changedKeys.some(key => current.checked[key] !== checked[key])
              )
                return current;
              const restoredChecks = { ...current.checked };
              for (const key of changedKeys) {
                if (Object.hasOwn(prev.checked, key)) {
                  restoredChecks[key] = prev.checked[key];
                } else {
                  delete restoredChecks[key];
                }
              }
              restored = true;
              return { ...current, checked: restoredChecks };
            });
            return restored;
          };
          change = { count: changedKeys.length, checked: !wasChecked, restore };
        }
        return { ...prev, checked };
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
        customGames: (prev.customGames ?? []).filter(g => g.gameKey !== gameKey)
      })),
    [setState]
  );

  const scarfColors: ScarfColors = useMemo(() => {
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
  }, [state]);

  return [
    state,
    {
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
      scarfColors
    },
    cloud,
    store
  ];
}
