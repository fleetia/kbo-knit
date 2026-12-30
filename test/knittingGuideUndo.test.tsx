import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import data from "../data/2026.json";
import { App } from "../src/App";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("restores only the last knitting guide change, including every affected row", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) =>
      input.startsWith("/data/")
        ? Response.json(data)
        : new Response(null, { status: 401 })
    )
  );
  render(<App />);
  const go = async (name: string) =>
    fireEvent.click(await screen.findByRole("tab", { name }));
  await go("뜨개 가이드");
  const rows = screen.getAllByRole<HTMLInputElement>("checkbox", {
    name: /^(?!남은 단만$)/
  });
  fireEvent.click(rows[3]);
  fireEvent.click(rows[5]);
  fireEvent.click(screen.getByRole("button", { name: "되돌리기" }));
  expect(rows.slice(0, 7).map(row => row.checked)).toEqual([
    true,
    true,
    true,
    true,
    false,
    false,
    false
  ]);
  expect(document.activeElement).toBe(rows[5]);
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
  fireEvent.click(rows[1]);
  expect(rows.slice(0, 7).map(row => row.checked)).toEqual([
    true,
    false,
    false,
    false,
    false,
    false,
    false
  ]);
  fireEvent.keyDown(rows[1], { key: "z", ctrlKey: true });
  expect(rows.slice(0, 7).map(row => row.checked)).toEqual([
    true,
    true,
    true,
    true,
    false,
    false,
    false
  ]);
  fireEvent.click(rows[4]);
  await go("목도리 패턴");
  await go("뜨개 가이드");
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
  expect(
    screen.getAllByRole<HTMLInputElement>("checkbox", {
      name: /^(?!남은 단만$)/
    })[4].checked
  ).toBe(true);
});

it("shares one undo behavior across the pattern and counter without replaying a previous tab", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.startsWith("/data/")
        ? Response.json(data)
        : new Response(null, { status: 401 })
    )
  );
  render(<App />);
  fireEvent.click(await screen.findByRole("tab", { name: "목도리 패턴" }));
  const forth = screen.getByRole("button", { name: /^4단,/ });
  fireEvent.click(forth);
  expect(forth.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText("4단을 완료로 표시했어요.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "되돌리기" }));
  expect(forth.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(forth);
  fireEvent.click(screen.getByRole("tab", { name: "단수 카운터" }));
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
  const minus = screen.getByRole("button", { name: "이전 단" });
  fireEvent.click(minus);
  expect(screen.getByRole("status").textContent).toBe("");
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
  fireEvent.keyDown(minus, { key: "z", metaKey: true });
  const plus = screen.getAllByRole("button", { name: "다음 단" })[1];
  fireEvent.click(plus);
  expect(screen.getByRole("status").textContent).toBe("");
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
  fireEvent.keyDown(plus, { key: "z", ctrlKey: true });
  fireEvent.click(screen.getByRole("tab", { name: "목도리 패턴" }));
  expect(
    screen.getByRole("button", { name: /^4단,/ }).getAttribute("aria-pressed")
  ).toBe("true");
  expect(
    screen.getByRole("button", { name: /^5단,/ }).getAttribute("aria-pressed")
  ).toBe("false");
});
