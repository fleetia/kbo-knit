import { useState, useCallback, type ReactNode } from "react";
import type { ScarfRow, ScarfColors } from "../../types/game.types";
import { RESULT_LABELS } from "../../constants/teams";
import { buildLegend } from "../../utils/legendUtils";
import { Legend } from "../legend/Legend";
import * as s from "./ScarfPreview.css";

type Props = {
  rows: ScarfRow[];
  futurePattern?: ReactNode;
  remainingLabel?: string;
  colors: ScarfColors;
  awaySame: boolean;
  wins: number;
  draws: number;
  losses: number;
  cancels: number;
  showCancelLegend?: boolean;
  checked: Record<string, boolean>;
  onToggleCheck: (gameKey: string) => void;
};

export function ScarfPreview({
  rows,
  futurePattern,
  remainingLabel,
  colors,
  awaySame,
  wins,
  draws,
  losses,
  cancels,
  showCancelLegend,
  checked,
  onToggleCheck
}: Props) {
  const legend = buildLegend(colors, awaySame, showCancelLegend);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const handleRowClick = useCallback(
    (gameKey: string, pointer: boolean) => {
      const isMobile = window.matchMedia("(hover: none)").matches;
      if (pointer && isMobile) {
        if (expandedKey === gameKey) {
          onToggleCheck(gameKey);
          setExpandedKey(null);
        } else {
          setExpandedKey(gameKey);
        }
      } else {
        setExpandedKey(null);
        onToggleCheck(gameKey);
      }
    },
    [expandedKey, onToggleCheck]
  );

  return (
    <div className={s.container}>
      <div className={s.header}>
        <span className={s.stats}>
          {wins + draws + losses}경기 | {wins}승 {draws}무 {losses}패
          {cancels > 0 && ` | 취소 ${cancels}`}
          {remainingLabel && ` | ${remainingLabel}`}
        </span>
      </div>

      <div className={s.scarf}>
        {rows.map((r, i) => {
          const isDone = Boolean(checked[r.rowKey]);
          const result =
            r.result === "cancel"
              ? "취소"
              : `${r.score} ${RESULT_LABELS[r.result]}`;
          const isExpanded = expandedKey === r.rowKey;
          return (
            <button
              key={r.rowKey}
              type="button"
              aria-label={`${i + 1}단, ${r.date} ${r.isHome ? "홈" : "원정"} vs ${r.opponent}, ${result}`}
              aria-pressed={isDone}
              className={`${s.row} ${isDone ? s.done : ""} ${isExpanded ? s.expanded : ""}`}
              onClick={event => handleRowClick(r.rowKey, event.detail > 0)}
            >
              <span className={s.bar} style={{ background: r.color }}>
                <span className={s.tooltip}>
                  {r.date} {r.prefix} vs {r.opponent} {result}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {futurePattern}
      <Legend items={legend} />
    </div>
  );
}
