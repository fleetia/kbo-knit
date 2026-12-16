import { useLayoutEffect, useRef, useState } from "react";
import { useCurrentRow } from "../../hooks/useCurrentRow";
import type { ScarfRow } from "../../types/game.types";
import { useProgress } from "../../hooks/useProgress";
import * as s from "./KnittingGuide.css";

type Props = {
  rows: ScarfRow[];
  checked: Record<string, boolean>;
  onToggleCheck: (gameKey: string) => (() => boolean) | undefined;
};

export function KnittingGuide({ rows, checked, onToggleCheck }: Props) {
  const { doneCount, total, percentage } = useProgress(rows, checked);

  const { currentRow } = useCurrentRow(rows, checked);
  const next = rows[currentRow];
  const listRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLLabelElement>(null);
  const [last, setLast] = useState<{
    row: number;
    input: HTMLInputElement;
    undo: () => boolean;
  } | null>(null);
  const [status, setStatus] = useState("");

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

  function undoLast() {
    if (!last) return;
    const restored = last.undo();
    if (last.input.isConnected) last.input.focus({ preventScroll: true });
    setLast(null);
    setStatus(
      restored
        ? `${last.row}단 변경을 되돌렸어요.`
        : "진행 상태가 바뀌어 되돌릴 수 없어요."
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

      <div className={s.undoStrip}>
        <span role="status">{status}</span>
        {last && (
          <button type="button" className={s.resume} onClick={undoLast}>
            되돌리기
          </button>
        )}
      </div>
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
                onKeyDown={event => {
                  if (
                    last &&
                    (event.ctrlKey || event.metaKey) &&
                    !event.altKey &&
                    !event.shiftKey &&
                    event.key.toLowerCase() === "z"
                  ) {
                    event.preventDefault();
                    undoLast();
                  }
                }}
                onChange={event => {
                  const undo = onToggleCheck(r.rowKey);
                  setLast(
                    undo
                      ? { row: i + 1, input: event.currentTarget, undo }
                      : null
                  );
                  if (undo)
                    setStatus(
                      `${i + 1}단 변경. 되돌리기 버튼이나 Ctrl+Z 또는 Command+Z로 취소할 수 있어요.`
                    );
                }}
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
