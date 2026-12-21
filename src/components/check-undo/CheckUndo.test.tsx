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
