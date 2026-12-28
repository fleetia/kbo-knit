import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useKboData } from "../useKboData";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("keeps an upcoming missing file separate from a failed request and retries the same selection", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-01-02T00:00:00Z"));
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(Response.json({ season: 2026, games: [] }));
  vi.stubGlobal("fetch", fetcher);
  const { result, rerender } = renderHook(({ year }) => useKboData(year), {
    initialProps: { year: 2027 }
  });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.error).toBeNull();
  rerender({ year: 2026 });
  await waitFor(() => expect(result.current.error).toBeTruthy());
  act(() => result.current.retry());
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(result.current.error).toBeNull();
  expect(fetcher.mock.calls[2][0]).toContain("2026.json");
});
it.each([404, 500])(
  "reports HTTP %i for a missing or broken historical file",
  async status => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status }))
    );
    const { result } = renderHook(() => useKboData(2024));
    await waitFor(() => expect(result.current.error).toBeTruthy());
  }
);
