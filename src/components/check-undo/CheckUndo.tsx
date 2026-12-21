import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@fleetia/lagrange";
import type { CheckChange } from "../../hooks/useAppState";
import * as s from "./CheckUndo.css";

type Props = {
  toggle: (key: string) => CheckChange | undefined;
  children: (toggle: (key: string, source: HTMLElement) => void) => ReactNode;
};

export function CheckUndo({ toggle, children }: Props) {
  const [last, setLast] = useState<
    (CheckChange & { source: HTMLElement }) | null
  >(null);
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!visible || hovered || focused) return;
    const timer = window.setTimeout(() => setVisible(false), 8000);
    return () => window.clearTimeout(timer);
  }, [visible, hovered, focused, last, message]);

  function record(key: string, source: HTMLElement) {
    const change = toggle(key);
    if (!change) return;
    setLast({ ...change, source });
    if (change.count < 2) {
      setVisible(false);
      setHovered(false);
      setFocused(false);
      return;
    }
    setMessage(
      `${change.count}단을 ${change.checked ? "완료로 표시했어요" : "체크 해제했어요"}.`
    );
    setVisible(true);
  }
  function undo() {
    if (!last) return;
    const restored = last.restore();
    setLast(null);
    setMessage(
      restored
        ? "마지막 단 변경을 되돌렸어요."
        : "진행 상태가 바뀌어 되돌릴 수 없어요."
    );
    setVisible(last.count >= 2);
    if (last.source.isConnected) last.source.focus({ preventScroll: true });
    setFocused(false);
    setHovered(false);
  }
  return (
    <div
      onKeyDown={event => {
        const target = event.target;
        if (
          target instanceof HTMLElement &&
          target.matches(
            "[contenteditable], textarea, input:not([type=checkbox]):not([type=radio])"
          )
        )
          return;
        if (
          last &&
          (event.ctrlKey || event.metaKey) &&
          !event.altKey &&
          !event.shiftKey &&
          event.key.toLowerCase() === "z"
        ) {
          event.preventDefault();
          undo();
        }
      }}
    >
      <div className={s.slot}>
        <div className={`${s.strip} ${s.measure}`} aria-hidden="true">
          <span>진행 상태가 바뀌어 되돌릴 수 없어요.</span>
          <Button
            type="button"
            variant="secondary"
            size="compact"
            tabIndex={-1}
          >
            되돌리기
          </Button>
        </div>
        <div
          className={visible ? s.strip : s.inactive}
          onMouseEnter={() => {
            if (visible) setHovered(true);
          }}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setFocused(false);
          }}
        >
          <span role="status">{visible ? message : ""}</span>
          {visible && last && (
            <Button
              type="button"
              variant="secondary"
              size="compact"
              onClick={undo}
            >
              되돌리기
            </Button>
          )}
        </div>
      </div>
      {children(record)}
    </div>
  );
}
