import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Game, TeamCode, Venue } from "../../types/game.types";
import season from "../../../data/2027.json";
import { regularSchedule } from "../../utils/regularSchedule";
import { RemainingSchedule } from "./RemainingSchedule";

const games = season.games as Game[];

it.each([
  ["HANWHA", "all", "3월 20일 개막"],
  ["HANWHA", "home", "첫 홈 경기 3월 26일"],
  ["HANWHA", "away", "첫 원정 경기 3월 20일"],
  ["LG", "home", "첫 홈 경기 3월 20일"],
  ["LG", "away", "첫 원정 경기 3월 26일"]
] as const)(
  "2027 시즌 %s %s의 첫 경기 안내가 올바르다",
  (team, venue, label) => {
    const schedule = regularSchedule(games, team, "2027-01-01", games, venue);
    const { rerender } = render(
      <RemainingSchedule schedule={schedule} team={team} fixedRows={1} />
    );
    const heading = screen.getByRole("heading");
    expect(heading.textContent).toContain(label);
    if (venue !== "all") expect(heading.textContent).not.toContain("개막");
    rerender(
      <RemainingSchedule schedule={schedule} team={team} fixedRows={1} guide />
    );
    expect(screen.getByText(new RegExp(label)).textContent).toContain(label);
  }
);

it.each([
  ["HANWHA", "home", "첫 홈 경기 3월 26일"],
  ["LG", "away", "첫 원정 경기 3월 26일"]
] as const)(
  "시즌이 시작돼도 %s의 %s 첫 경기 전에는 해당 경기 안내를 유지한다",
  (team: TeamCode, venue: Venue, label: string) => {
    // Use the official 2027 fixture assignments and simulate results to 3/25.
    const started = games.map(g =>
      g.date < "2027-03-26" ? { ...g, awayScore: 1, homeScore: 2 } : g
    );
    const schedule = regularSchedule(
      started,
      team,
      "2027-03-26",
      started,
      venue
    );
    const { rerender } = render(
      <RemainingSchedule schedule={schedule} team={team} fixedRows={1} />
    );
    expect(screen.getByRole("heading").textContent).toContain(label);
    const played = started.map(g =>
      g.date === "2027-03-26" ? { ...g, awayScore: 1, homeScore: 2 } : g
    );
    rerender(
      <RemainingSchedule
        schedule={regularSchedule(played, team, "2027-03-27", played, venue)}
        team={team}
        fixedRows={1}
      />
    );
    expect(screen.getByRole("heading").textContent).not.toContain(label);
  }
);
