import { useState } from "react";
import { Button } from "@fleetia/lagrange";
import { TEAM_NAMES } from "../../constants/teams";
import type { TeamCode } from "../../types/game.types";
import type { RegularSchedule } from "../../utils/regularSchedule";
import { pendingRow, scarf } from "../scarf-preview/ScarfPreview.css";
import * as s from "./RemainingSchedule.css";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "UTC",
  month: "long",
  day: "numeric"
});
const dayFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "UTC",
  weekday: "short"
});
const PAGE_SIZE = 10;
const dateLabel = (date: string) => dateFormat.format(new Date(date));

export function RemainingSchedule({
  schedule,
  team,
  fixedRows,
  guide = false
}: {
  schedule: RegularSchedule;
  team: TeamCode;
  fixedRows: number | null;
  guide?: boolean;
}) {
  const { remaining, upcoming, awaitingResults, unassigned, opening, venue } =
    schedule;
  const [limit, setLimit] = useState(PAGE_SIZE);
  if (!remaining && !schedule.excludedUnassigned) return null;
  const openingLabel = opening
    ? TEAM_NAMES[team] +
      " · " +
      (venue === "home"
        ? "첫 홈 경기 " + dateLabel(opening)
        : venue === "away"
          ? "첫 원정 경기 " + dateLabel(opening)
          : dateLabel(opening) + " 개막") +
      " · "
    : "";
  const countLabel =
    "남은 경기 " +
    remaining +
    (fixedRows !== null ? " · 예상 " + remaining * fixedRows + "단" : "");
  return (
    <section
      className={s.section}
      aria-label={guide ? "다가오는 경기" : "정규시즌 남은 경기"}
    >
      <h3 className={s.label}>
        {guide ? "다가오는 경기" : (openingLabel || "여기부터 ") + countLabel}
      </h3>
      {schedule.excludedUnassigned && (
        <p>
          홈·원정이 정해지지 않은 {schedule.excludedUnassigned}경기는 예상
          단수에서 뺐어요.
        </p>
      )}
      {guide && (
        <p>
          {openingLabel}
          {countLabel}
        </p>
      )}
      {(unassigned > 0 || awaitingResults.length > 0) && (
        <p>
          {awaitingResults.length > 0 &&
            "결과 집계 중 " + awaitingResults.length + "경기"}
          {awaitingResults.length > 0 && unassigned > 0 && " · "}
          {unassigned > 0 && "추후 편성 " + unassigned + "경기"}
        </p>
      )}
      {guide ? (
        upcoming.length > 0 && (
          <>
            <ul className={s.games} aria-label="편성된 경기 목록">
              {upcoming.slice(0, limit).map(g => (
                <li key={g.gameKey}>
                  {dateLabel(g.date)} ({dayFormat.format(new Date(g.date))}) ·{" "}
                  {g.homeTeam === team ? "홈" : "원정"} ·{" "}
                  {TEAM_NAMES[g.homeTeam === team ? g.awayTeam : g.homeTeam]}
                </li>
              ))}
            </ul>
            {upcoming.length > limit && (
              <Button
                variant="secondary"
                onClick={() => setLimit(n => n + PAGE_SIZE)}
              >
                더 보기
              </Button>
            )}
          </>
        )
      ) : fixedRows !== null ? (
        <div
          className={scarf}
          role="region"
          aria-label="체크할 수 없는 예정 패턴 미리보기"
        >
          {Array.from({ length: remaining * fixedRows }, (_, i) => (
            <span aria-hidden="true" className={pendingRow} key={i} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
