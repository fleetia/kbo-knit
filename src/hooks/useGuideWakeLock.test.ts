import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useGuideWakeLock } from "./useGuideWakeLock";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup() {
  let visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(
    () => visibility as DocumentVisibilityState
  );
  vi.stubGlobal("isSecureContext", true);
  const lock = () => {
    const sentinel = Object.assign(new EventTarget(), {
      released: false,
      release: vi.fn(async () => {
        sentinel.released = true;
        sentinel.dispatchEvent(new Event("release"));
      })
    });
    return sentinel;
  };
  const request = vi.fn(async () => lock());
  vi.stubGlobal("navigator", { wakeLock: { request } });
  return {
    request,
    lock,
    async show(value: string) {
      await act(async () => {
        visibility = value;
        document.dispatchEvent(new Event("visibilitychange"));
      });
    }
  };
}

it("skips requests when unsupported, off or outside the guide", async () => {
  const { request } = setup();
  const { result, rerender } = renderHook(
    ({ enabled, active }) => useGuideWakeLock(enabled, active),
    { initialProps: { enabled: false, active: true } }
  );
  rerender({ enabled: true, active: false });
  expect(request).not.toHaveBeenCalled();
  vi.stubGlobal("isSecureContext", false);
  rerender({ enabled: true, active: true });
  expect(result.current.supported).toBe(false);
  expect(request).not.toHaveBeenCalled();
});

it("releases on hide or guide exit and reacquires only on visible reentry", async () => {
  const { request, lock, show } = setup();
  const first = lock();
  const second = lock();
  request.mockResolvedValueOnce(first).mockResolvedValueOnce(second);
  const { result, rerender } = renderHook(
    ({ active }) => useGuideWakeLock(true, active),
    { initialProps: { active: true } }
  );
  await act(async () => {});
  expect(result.current.status).toBe("active");
  await show("hidden");
  expect(first.release).toHaveBeenCalledOnce();
  expect(result.current.status).toBe("idle");
  await show("visible");
  expect(result.current.status).toBe("active");
  rerender({ active: false });
  expect(second.release).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledTimes(2);
  rerender({ active: true });
  await act(async () => {});
  expect(request).toHaveBeenCalledTimes(3);
});

it("releases late results and does not loop after denial or revocation", async () => {
  const { request, lock, show } = setup();
  const late = lock();
  const third = lock();
  let resolve!: (value: typeof late) => void;
  request
    .mockReturnValueOnce(
      new Promise(r => {
        resolve = r;
      })
    )
    .mockRejectedValueOnce(new DOMException("Denied", "NotAllowedError"))
    .mockResolvedValueOnce(third);
  const { result } = renderHook(() => useGuideWakeLock(true, true));
  await show("hidden");
  await show("visible");
  expect(result.current.status).toBe("unavailable");
  await act(async () => {
    resolve(late);
  });
  expect(late.release).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledTimes(2);
  await show("hidden");
  await show("visible");
  expect(result.current.status).toBe("active");
  await act(async () => {
    await third.release();
  });
  expect(result.current.status).toBe("unavailable");
  expect(request).toHaveBeenCalledTimes(3);
});
