import type { AppState, Game, TeamCode, Venue } from "../types/game.types";

type Project = Pick<AppState, "season" | "team" | "venue">;
export function progressKey({ season, team, venue = "all" }: Project) {
  return season + "-" + team + (venue === "all" ? "" : "-" + venue);
}
export function switchProject(state: AppState, project: Project): AppState {
  const before = progressKey(state),
    after = progressKey(project);
  if (before === after) return state;
  const checkedMap = { ...state.checkedMap, [before]: state.checked };
  return {
    ...state,
    season: project.season,
    team: project.team,
    venue: project.venue ?? "all",
    checkedMap,
    checked: checkedMap[after] ?? {}
  };
}
export function matchesVenue(game: Game, team: TeamCode, venue: Venue = "all") {
  return (
    (venue !== "away" && game.homeTeam === team) ||
    (venue !== "home" && game.awayTeam === team)
  );
}
export function venueSuffix(venue: Venue = "all") {
  return venue === "home"
    ? " · 홈 경기"
    : venue === "away"
      ? " · 원정 경기"
      : "";
}
