import { useId, useState } from "react";
import { Button } from "@fleetia/lagrange";
import type { RecordLine, seasonRecap, Streak } from "../../utils/seasonRecap";
import * as s from "./SeasonRecap.css";

const recordText = (r: RecordLine) => `${r.win}승 ${r.draw}무 ${r.loss}패`;
const shortDate = (date: string) => date.slice(5).replace("-", ".");

export function SeasonRecap({
  data,
  onJump
}: {
  data: ReturnType<typeof seasonRecap>;
  onJump: (result: "win" | "loss", streak: Streak) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <section className={s.section} aria-label="시즌 돌아보기">
      <Button
        type="button"
        variant="secondary"
        size="compact"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        시즌 돌아보기 {open ? "접기" : "펼치기"}
      </Button>
      <div id={id} hidden={!open}>
        {open && (
          <div className={s.panel}>
            <dl className={s.lines}>
              {(
                [
                  ["홈", data.home],
                  ["원정", data.away]
                ] as const
              ).map(([name, record]) => (
                <div className={s.line} key={name}>
                  <dt>{name}</dt>
                  <dd className={s.record}>{recordText(record)}</dd>
                </div>
              ))}
            </dl>
            {(["win", "loss"] as const).map(result => {
              const st = data.best[result],
                label = result === "win" ? "연승" : "연패";
              return (
                <div key={result} className={s.line}>
                  <span>최장 {label}</span>
                  {st ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="compact"
                      onClick={() => onJump(result, st)}
                      aria-label={`${st.count}${label} 구간 보기, ${st.from}단부터 ${st.to}단까지`}
                    >
                      {st.count}
                      {label} · {shortDate(st.start)}~{shortDate(st.end)} ·{" "}
                      {st.from}~{st.to}단
                    </Button>
                  ) : (
                    <span>없음</span>
                  )}
                </div>
              );
            })}
            <div className={s.line}>
              <span>최다 점수 차 승리</span>
              <span>
                {data.biggest
                  ? `${data.biggest.margin}점 차 · ${shortDate(data.biggest.date)} ${data.biggest.opponent}전 ${data.biggest.score}`
                  : "없음"}
              </span>
            </div>
            <h3 className={s.label}>상대 팀별 성적</h3>
            {data.opponents.length ? (
              <dl className={s.lines}>
                {data.opponents.map(([team, r]) => (
                  <div className={s.line} key={team}>
                    <dt>{team}</dt>
                    <dd className={s.record}>{recordText(r)}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <span>완료된 경기가 없어요.</span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
