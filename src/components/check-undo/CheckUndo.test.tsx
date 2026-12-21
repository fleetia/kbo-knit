import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CheckUndo } from "./CheckUndo";

afterEach(() => vi.useRealTimers());

it("keeps a focused action available, and retains keyboard undo after the notice expires", () => {
  vi.useFakeTimers();
  const restore = vi.fn(() => true);
  render(
    <CheckUndo toggle={() => ({ count: 3, checked: true, restore })}>
      {toggle => (
        <button onClick={e => toggle("row", e.currentTarget)}>체크</button>
      )}
    </CheckUndo>
  );
  const row = screen.getByRole("button", { name: "체크" });
  fireEvent.click(row);
  const button = screen.getByRole("button", { name: "되돌리기" });
  fireEvent.focus(button);
  act(() => vi.advanceTimersByTime(16000));
  expect(screen.getByRole("button", { name: "되돌리기" })).toBe(button);
  fireEvent.blur(button);
  act(() => vi.advanceTimersByTime(8000));
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
  fireEvent.keyDown(row, { key: "z", ctrlKey: true });
  expect(restore).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(row);
});

it("replaces a bulk notice with silent keyboard undo for a single row", () => {
  const restoreBulk = vi.fn(() => true);
  const restoreSingle = vi.fn(() => true);
  render(
    <CheckUndo
      toggle={key =>
        key === "bulk"
          ? { count: 2, checked: false, restore: restoreBulk }
          : { count: 1, checked: true, restore: restoreSingle }
      }
    >
      {toggle => (
        <>
          <button onClick={e => toggle("bulk", e.currentTarget)}>
            여러 단
          </button>
          <button onClick={e => toggle("single", e.currentTarget)}>
            한 단
          </button>
        </>
      )}
    </CheckUndo>
  );
  const bulk = screen.getByRole("button", { name: "여러 단" });
  const single = screen.getByRole("button", { name: "한 단" });
  const status = screen.getByRole("status");
  fireEvent.click(single);
  expect(status.textContent).toBe("");
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();

  fireEvent.click(bulk);
  expect(status.textContent).toBe("2단을 체크 해제했어요.");
  expect(screen.getByRole("button", { name: "되돌리기" })).toBeTruthy();

  fireEvent.click(single);
  expect(status.textContent).toBe("");
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
  fireEvent.keyDown(single, { key: "z", metaKey: true });
  expect(restoreSingle).toHaveBeenCalledTimes(1);
  expect(restoreBulk).not.toHaveBeenCalled();
  expect(status.textContent).toBe("");
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
});
