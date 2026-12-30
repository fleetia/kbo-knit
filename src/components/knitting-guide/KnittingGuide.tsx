import { Button } from "@fleetia/lagrange";
import { monthSections } from "../../utils/monthSections";
import { Fragment, useLayoutEffect, useRef } from "react";
import { useCurrentRow } from "../../hooks/useCurrentRow";
import type { ScarfRow } from "../../types/game.types";
import { useProgress } from "../../hooks/useProgress";
import * as s from "./KnittingGuide.css";
import * as extra from "./KnittingGuideExtras.css";

type Props = {
  rows: ScarfRow[];
  checked: Record<string, boolean>;
  onToggleCheck: (gameKey: string) => void;
};

export function KnittingGuide({ rows, checked, onToggleCheck }: Props) {
  const { doneCount, total, percentage } = useProgress(rows, checked);

  const { currentRow } = useCurrentRow(rows, checked);
  const next = rows[currentRow];
  const listRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLLabelElement>(null);

  const months = monthSections(rows);
  const monthStarts = new Map(months.map(month => [month.start, month]));
  const monthRefs = useRef(new Map<number, HTMLHeadingElement>());

  function jumpToMonth(start: number) {
    const list = listRef.current;
    const heading = monthRefs.current.get(start);
    if (!list || !heading) return;
    list.scrollTop = heading.offsetTop;
    heading.focus({ preventScroll: true });
  }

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

      {months.length > 0 && (
        <nav aria-label="월별 단으로 이동" className={extra.monthNav}>
          {months.map(month => (
            <Button
              key={month.start}
              type="button"
              variant="secondary"
              size="compact"
              onClick={() => jumpToMonth(month.start)}
            >
              {month.label}
            </Button>
          ))}
        </nav>
      )}
      <div ref={listRef} className={s.list}>
        {rows.map((r, i) => {
          const isChecked = Boolean(checked[r.rowKey]);
          const loc = r.prefix === "H" ? "홈" : "원정";

          const month = monthStarts.get(i);
          return (
            <Fragment key={r.rowKey}>
              {month && (
                <h3
                  className={extra.monthHeading}
                  tabIndex={-1}
                  ref={node => {
                    if (node) monthRefs.current.set(i, node);
                    else monthRefs.current.delete(i);
                  }}
                >
                  {month.label} · {month.gameCount}경기 · {month.rowCount}단
                </h3>
              )}
              <label
                ref={i === currentRow ? nextRef : undefined}
                className={`${s.row} ${isChecked ? s.checked : i === currentRow ? s.current : ""}`}
              >
                <input
                  type="checkbox"
                  className={s.checkbox}
                  aria-current={i === currentRow ? "step" : undefined}
                  checked={isChecked}
                  onChange={() => onToggleCheck(r.rowKey)}
                />
                <span className={s.rowNum}>{i + 1}</span>
                <span className={s.swatch} style={{ background: r.color }} />
                <span>
                  {r.date} {loc} vs {r.opponent} {r.score}
                </span>
              </label>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
