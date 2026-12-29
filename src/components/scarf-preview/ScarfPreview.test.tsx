import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { ScarfRow } from "../../types/game.types";
import { ScarfPreview } from "./ScarfPreview";

it("retains the selected result on a row/check rerender and clears it on context remount", () => {
  const color = { win: "#fff", draw: "#fff", loss: "#fff", cancel: "#fff" };
  const row: ScarfRow = {
    gameKey: "a",
    rowKey: "a",
    color: "#fff",
    result: "win",
    isHome: true,
    date: "2026-04-01",
    opponent: "LG",
    score: "3:1",
    prefix: "H"
  };
  const onToggleCheck = vi.fn();
  const preview = (key: string, checked: boolean) => (
    <ScarfPreview
      key={key}
      rows={[{ ...row }]}
      colors={{ home: color, away: color }}
      wins={1}
      draws={0}
      losses={0}
      cancels={0}
      awaySame
      checked={{ a: checked }}
      onToggleCheck={onToggleCheck}
    />
  );
  const app = render(preview("one", false));
  fireEvent.click(screen.getByRole("button", { name: "시즌 돌아보기 펼치기" }));
  fireEvent.click(screen.getByRole("button", { name: /1연승 구간 보기/ }));
  const selected = () =>
    screen.getByRole("button", { name: /선택한 구간, 1단/ });
  expect(selected()).toBe(document.activeElement);
  expect(onToggleCheck).not.toHaveBeenCalled();
  app.rerender(preview("one", true));
  expect(selected().getAttribute("aria-pressed")).toBe("true");
  app.rerender(preview("two", true));
  expect(screen.queryByRole("button", { name: /선택한 구간/ })).toBeNull();
});
