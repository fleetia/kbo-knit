import { useLayoutEffect, useRef } from "react";
import { useCurrentRow } from "../../hooks/useCurrentRow";
import type { ScarfRow } from "../../types/game.types";
import { useProgress } from "../../hooks/useProgress";
import * as s from "./KnittingGuide.css";

type Props = {
  rows: ScarfRow[];
  checked: Record<string, boolean>;
  onToggleCheck: (gameKey: string) => void;
  screenLock?: {
    enabled: boolean;
    status: string;
    onChange: (enabled: boolean) => void;
  };
};

export function KnittingGuide({
  rows,
  checked,
  onToggleCheck,
  screenLock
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

      {screenLock && (
        <div>
          <label className={s.screenLock}>
            <input
              type="checkbox"
              checked={screenLock.enabled}
              onChange={event =>
                screenLock.onChange(event.currentTarget.checked)
              }
            />
            화면 꺼짐 방지
          </label>
          <span className={s.screenStatus} role="status">
            {screenLock.enabled &&
              (screenLock.status === "active"
                ? "화면을 켜 두고 있어요."
                : screenLock.status === "unavailable"
                  ? "화면 꺼짐 방지가 적용되지 않았어요. 껐다가 다시 켜 보세요."
                  : screenLock.status === "requesting"
                    ? "화면 꺼짐 방지 요청 중…"
                    : "화면 꺼짐 방지가 일시 중지됐어요.")}
          </span>
        </div>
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
                onChange={() => onToggleCheck(r.rowKey)}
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
