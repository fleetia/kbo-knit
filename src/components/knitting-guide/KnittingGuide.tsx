import { useLayoutEffect, useRef } from "react";
import { useCurrentRow } from "../../hooks/useCurrentRow";
import type { ScarfRow } from "../../types/game.types";
import { useProgress } from "../../hooks/useProgress";
import * as s from "./KnittingGuide.css";

import { PatternPrint, type PatternSettings } from "./PatternPrint";

type Props = {
  printSettings?: PatternSettings;
  rows: ScarfRow[];
  checked: Record<string, boolean>;
  onToggleCheck: (gameKey: string, source: HTMLElement) => void;
};

export function KnittingGuide({
  rows,
  checked,
  onToggleCheck,
  printSettings
}: Props) {
  const { doneCount, total, percentage } = useProgress(rows, checked);

  const { currentRow } = useCurrentRow(rows, checked);
  const next = rows[currentRow];
  const listRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLLabelElement>(null);
  function scrollToNext() {
    const list = listRef.current;
    const row = nextRef.current;
    if (!list || !row) return;
    // Scroll the list only, keeping the page and its tab controls in place.
    list.scrollTop = Math.max(
      0,
      row.offsetTop - (list.clientHeight - row.offsetHeight) / 2
    );
  }

  // App remounts the guide on each visit. Checking a row must not move the list.
  useLayoutEffect(scrollToNext, []);

  return (
    <div className={s.container}>
      <div className={s.header}>
        <span className={s.progress}>
          {doneCount} / {total}단 완료 ({percentage}%)
        </span>
        {next ? (
          <button
            type="button"
            className={s.resume}
            onClick={() => {
              scrollToNext();
              nextRef.current?.control?.focus({ preventScroll: true });
            }}
          >
            다음 단: {currentRow + 1}단 ({next.date} vs {next.opponent})
          </button>
        ) : total > 0 ? (
          <span role="status">모든 단을 완성했어요!</span>
        ) : null}
      </div>

      {printSettings && (
        <PatternPrint settings={printSettings} rows={rows} checked={checked} />
      )}
      <div ref={listRef} className={s.list}>
        {rows.map((r, i) => {
          const isChecked = Boolean(checked[r.rowKey]);
          const loc = r.prefix === "H" ? "홈" : "원정";

          return (
            <label
              key={r.rowKey}
              ref={i === currentRow ? nextRef : undefined}
              className={`${s.row} ${isChecked ? s.checked : i === currentRow ? s.current : ""}`}
            >
              <input
                type="checkbox"
                className={s.checkbox}
                aria-current={i === currentRow ? "step" : undefined}
                checked={isChecked}
                onChange={event => onToggleCheck(r.rowKey, event.currentTarget)}
              />
              <span className={s.rowNum}>{i + 1}</span>
              <span className={s.swatch} style={{ background: r.color }} />
              <span>
                {r.date} {loc} vs {r.opponent} {r.score}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
