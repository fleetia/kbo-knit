import { TEAM_NAMES } from "../../constants/teams";
import type { TeamCode } from "../../types/game.types";
import type { RegularSchedule } from "../../utils/regularSchedule";
import * as s from "./RemainingSchedule.css";
function dateLabel(date: string) {
  const [, m, d] = date.split("-");
  return Number(m) + "월 " + Number(d) + "일";
}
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
  const { remaining, upcoming, unassigned, opening } = schedule;
  if (!remaining) return null;
  return (
    <section
      className={s.section}
      aria-label={guide ? "다가오는 경기" : "정규시즌 남은 경기"}
    >
      <h3 className={s.label}>
        {guide ? "다가오는 경기" : "여기부터 남은 경기 " + remaining}
      </h3>
      <p>
        {opening && dateLabel(opening) + " 개막 · "}남은 경기 {remaining}
        {fixedRows !== null && " · 예상 " + remaining * fixedRows + "단"}
      </p>
      {guide ? (
        upcoming.length > 0 && (
          <ul className={s.games} tabIndex={0} aria-label="편성된 경기 목록">
            {upcoming.map(g => (
              <li key={g.gameKey}>
                {dateLabel(g.date)} · {g.homeTeam === team ? "홈" : "원정"} ·{" "}
                {TEAM_NAMES[g.homeTeam === team ? g.awayTeam : g.homeTeam]}
              </li>
            ))}
          </ul>
        )
      ) : (
        <div
          className={s.outlines}
          role="region"
          aria-label="체크할 수 없는 예정 패턴 미리보기"
          tabIndex={0}
        >
          {Array.from({ length: remaining * (fixedRows ?? 1) }, (_, i) => (
            <span aria-hidden="true" className={s.outline} key={i} />
          ))}
        </div>
      )}
      {unassigned > 0 && <p>추후 편성 {unassigned}경기</p>}
    </section>
  );
}
