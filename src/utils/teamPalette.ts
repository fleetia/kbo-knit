import { DEFAULT_STATE } from "../constants/defaults";
import { TEAM_COLORS } from "../constants/teams";
import type { AppState, TeamCode, YarnPalette } from "../types/game.types";

export function defaultTeamPalette(
  team: TeamCode,
  base: YarnPalette = DEFAULT_STATE.colors
): YarnPalette {
  const { win, draw, loss } = TEAM_COLORS[team];
  return {
    ...base,
    homeWin: win,
    homeDraw: draw,
    homeLoss: loss
  };
}

export function switchTeam(state: AppState, team: TeamCode): AppState {
  if (team === state.team) return state;
  const { [team]: palette, ...inactive } = state.teamPalettes ?? {};
  const checkedMap = {
    ...state.checkedMap,
    [`${state.season}-${state.team}`]: state.checked
  };
  return {
    ...state,
    team,
    colors: palette ?? defaultTeamPalette(team, state.colors),
    teamPalettes: { ...inactive, [state.team]: state.colors },
    checked: checkedMap[`${state.season}-${team}`] ?? {},
    checkedMap
  };
}
