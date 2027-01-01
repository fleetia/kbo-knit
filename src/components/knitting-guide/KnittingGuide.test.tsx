import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ScarfRow } from "../../types/game.types";
import { KnittingGuide } from "./KnittingGuide";
import { ScarfPreview } from "../scarf-preview/ScarfPreview";

afterEach(() => {
  vi.restoreAllMocks();
});

const rows: ScarfRow[] = ["a", "b", "c"].map(rowKey => ({
  rowKey,
  gameKey: "game",
  date: "2026-06-10",
  color: "#000000",
  result: "win",
  isHome: false,
  prefix: "A",
  score: "4:2",
  opponent: "LG 트윈스"
}));

it("같은 경기의 여러 단 중 첫 미완료 단으로만 이동하고 진행 상태는 바꾸지 않는다", () => {
  const onToggleCheck = vi.fn();
  const { rerender } = render(
    <KnittingGuide
      rows={rows}
      checked={{ a: true, c: true }}
      onToggleCheck={onToggleCheck}
    />
  );
  const next = screen.getByRole("button", {
    name: "다음 단: 2단 (2026-06-10 vs LG 트윈스)"
  });
  const checkbox = screen.getAllByRole("checkbox")[1];
  expect(checkbox.getAttribute("aria-current")).toBe("step");
  expect(document.activeElement).not.toBe(checkbox);
  fireEvent.click(next);
  expect(document.activeElement).toBe(checkbox);
  expect(onToggleCheck).not.toHaveBeenCalled();
  fireEvent.click(checkbox);
  expect(onToggleCheck).toHaveBeenCalledWith("b", checkbox);
  rerender(
    <KnittingGuide
      rows={rows}
      checked={{ a: true, b: true, c: true }}
      onToggleCheck={onToggleCheck}
    />
  );
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByText("모든 단을 완성했어요!").getAttribute("role")).toBe(
    "status"
  );
  rerender(
    <KnittingGuide rows={[]} checked={{}} onToggleCheck={onToggleCheck} />
  );
  expect(screen.queryByText("모든 단을 완성했어요!")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});

it("패턴 단마다 경기 설명과 완료 상태를 표시하고 취소를 중복하지 않는다", () => {
  const onToggleCheck = vi.fn();
  const palette = { win: "#fff", draw: "#ddd", loss: "#222", cancel: "#999" };
  render(
    <ScarfPreview
      rows={[
        ...rows,
        {
          ...rows[0],
          rowKey: "x",
          gameKey: "other",
          isHome: true,
          prefix: "H",
          result: "cancel",
          score: "취소"
        }
      ]}
      colors={{ home: palette, away: palette }}
      awaySame
      wins={1}
      draws={0}
      losses={0}
      cancels={1}
      checked={{ a: true }}
      onToggleCheck={onToggleCheck}
    />
  );
  expect(
    screen.getByRole("button", {
      name: "1단, 2026-06-10 원정 vs LG 트윈스, 4:2 승",
      pressed: true
    })
  ).toBeTruthy();
  const second = screen.getByRole("button", { name: /^2단,/, pressed: false });
  expect(
    screen.getByRole("button", {
      name: "4단, 2026-06-10 홈 vs LG 트윈스, 취소"
    })
  ).toBeTruthy();
  fireEvent.click(second);
  expect(onToggleCheck).toHaveBeenCalledExactlyOnceWith("b", second);
});

it("가이드에 다시 들어올 때만 목록을 미완료 단으로 스크롤한다", () => {
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(2100);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(30);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(500);

  const guide = (checked: Record<string, boolean>) => (
    <KnittingGuide rows={rows} checked={checked} onToggleCheck={vi.fn()} />
  );
  const list = () =>
    screen.getByRole("checkbox", { current: "step" }).closest("label")!
      .parentElement!;
  const { rerender, unmount } = render(guide({ a: true }));
  expect(list().scrollTop).toBe(1865);
  list().scrollTop = 15;
  rerender(guide({ a: true, b: true }));
  expect(list().scrollTop).toBe(15);
  unmount();
  render(guide({ a: true, b: true }));
  expect(list().scrollTop).toBe(1865);
});
