import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Button, Checkbox } from "@fleetia/lagrange";
import { TEAM_NAMES } from "../../constants/teams";
import type { AppState, ScarfRow } from "../../types/game.types";
import { buildLegend } from "../../utils/legendUtils";
import { printRunLabel, printRuns } from "../../utils/printRuns";
import "./pattern-print.css";
import { venueSuffix } from "../../utils/venue";

export type PatternSettings = Pick<
  AppState,
  | "venue"
  | "team"
  | "season"
  | "rowMode"
  | "rowCount"
  | "cancelRowCount"
  | "awaySame"
  | "colors"
>;
const modes = {
  perGame: "경기당",
  perScore: "득점당",
  perOpScore: "득점/실점당",
  perDiff: "점수차이당"
};
function Swatch({ color }: { color: string }) {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14">
      <rect
        x="1"
        y="1"
        width="12"
        height="12"
        stroke="currentColor"
        fill={color}
      />
    </svg>
  );
}

function Sheet({
  rows,
  checked,
  settings,
  remaining
}: {
  rows: ScarfRow[];
  checked: Record<string, boolean>;
  settings: PatternSettings;
  remaining: boolean;
}) {
  const runs = useMemo(
    () => printRuns(rows, checked, remaining),
    [rows, checked, remaining]
  );
  const { colors, awaySame } = settings;
  const legend = useMemo(
    () =>
      buildLegend(
        {
          home: {
            win: colors.homeWin,
            draw: colors.homeDraw,
            loss: colors.homeLoss,
            cancel: colors.homeCancel
          },
          away: {
            win: colors.awayWin,
            draw: colors.awayDraw,
            loss: colors.awayLoss,
            cancel: colors.awayCancel
          }
        },
        awaySame,
        rows.some(r => r.result === "cancel")
      ),
    [colors, awaySame, rows]
  );
  const count = runs.reduce((n, r) => n + r.last - r.first + 1, 0);
  const title =
    TEAM_NAMES[settings.team] +
    " · " +
    settings.season +
    " 시즌 뜨개 도안" +
    venueSuffix(settings.venue);
  return (
    <article className="knit-paper" aria-label="인쇄용 도안">
      <h1>{title}</h1>
      <p>
        {modes[settings.rowMode]} {settings.rowCount}단 · 취소 경기{" "}
        {settings.cancelRowCount}단 · 총 {rows.length}단
      </p>
      <p>
        인쇄 범위: {remaining ? "남은 단만" : "모든 단"} · {count}단
      </p>
      <div className="knit-paper-key">
        <strong>색 범례</strong>
        {legend.map(r => (
          <span key={r.label}>
            <Swatch color={r.color} /> {r.label} {r.color.toUpperCase()}
          </span>
        ))}
      </div>
      <table>
        <caption>{title} · 작업표</caption>
        <thead>
          <tr>
            {["완료", "단 번호", "단 수", "결과 · 색 코드", "경기 날짜"].map(
              v => (
                <th key={v} scope="col">
                  {v}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {runs.map(r => (
            <tr key={r.first}>
              <td>□</td>
              <td>
                {r.first}
                {r.last !== r.first && "–" + r.last}단
              </td>
              <td>{r.last - r.first + 1}단</td>
              <td>
                <Swatch color={r.color} /> {printRunLabel(r, awaySame)}{" "}
                {r.color}
              </td>
              <td>
                {r.startDate}
                {r.endDate !== r.startDate && " – " + r.endDate}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {count === 0 && <p>인쇄할 단이 없어요.</p>}
    </article>
  );
}

export function PatternPrint(props: {
  rows: ScarfRow[];
  checked: Record<string, boolean>;
  settings: PatternSettings;
}) {
  const [remaining, setRemaining] = useState(false);
  return (
    <div className="knit-print-actions">
      <Checkbox
        checked={remaining}
        onChange={e => setRemaining(e.currentTarget.checked)}
      >
        남은 단만
      </Checkbox>
      <Button variant="secondary" size="compact" onClick={() => window.print()}>
        도안 인쇄
      </Button>
      {createPortal(<Sheet {...props} remaining={remaining} />, document.body)}
    </div>
  );
}
