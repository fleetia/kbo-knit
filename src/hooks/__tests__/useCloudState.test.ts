import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_STATE, STORAGE_KEY } from "../../constants/defaults";
import type { Account, StateEnvelope } from "../../cloud/types";
import {
  localKey,
  OWNER_KEY,
  readLocal,
  writeStored
} from "../../cloud/storage";
import { useCloudState } from "../useCloudState";

import { useAppState } from "../useAppState";
import { useCustomGameSync } from "../useCustomGameSync";
import type { Game } from "../../types/game.types";

const NOW = "2026-09-05T10:00:00.000Z";

function identity(sub = "user-a"): Account {
  return {
    sub,
    email: `${sub}@example.test`,
    supporter: true,
    grantedAt: NOW,
    csrfToken: "csrf-token",
    serverTime: NOW
  };
}

function envelope(
  rowCount = 2,
  modifiedAt = NOW,
  mutationId = "remote"
): StateEnvelope {
  return {
    schemaVersion: 2,
    state: { ...DEFAULT_STATE, rowCount },
    modifiedAt,
    mutationId,
    updatedAt: NOW
  };
}

function deferredResponse(): {
  promise: Promise<Response>;
  resolve: (response: Response) => void;
} {
  let resolve: (response: Response) => void = () => {};
  const promise = new Promise<Response>(finish => {
    resolve = finish;
  });
  return { promise, resolve };
}

async function settle(): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

async function advance(ms = 60_000): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  localStorage.clear();
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useCloudState", () => {
  it("syncs a non-supporter account and preserves its nickname", async () => {
    const writes: StateEnvelope[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) {
          return Response.json({
            ...identity(),
            supporter: false,
            grantedAt: null,
            cloudSyncEnabled: true,
            nickname: "뜨개팬"
          });
        }
        if (options?.method === "PUT") {
          const saved = JSON.parse(String(options.body)) as StateEnvelope;
          writes.push(saved);
          return Response.json(saved);
        }
        return Response.json(envelope());
      })
    );
    const { result } = renderHook(useCloudState);
    await settle();
    expect(result.current[0].account).toMatchObject({
      supporter: false,
      cloudSyncEnabled: true,
      nickname: "뜨개팬"
    });
    expect(result.current[0].status).toBe("synced");
    act(() => result.current[1].edit(state => ({ ...state, rowCount: 8 })));
    expect(result.current[0].status).toBe("pending");
    await advance();
    expect(writes[0].state.rowCount).toBe(8);
    expect(result.current[0].status).toBe("synced");
  });

  it.each([{ supporter: true, cloudSyncEnabled: false }, { supporter: false }])(
    "keeps sync disabled for account %j",
    async permission => {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValue(Response.json({ ...identity(), ...permission }));
      vi.stubGlobal("fetch", fetchMock);
      const { result } = renderHook(useCloudState);
      await settle();
      expect(result.current[0].status).toBe("local");
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await advance(180_000);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  );

  it.each(["return", "online", "manual"])(
    "keeps known guests idle and discovers login on %s",
    async trigger => {
      let authorized = false;
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockImplementation(async input => {
          if (String(input).endsWith("/me")) {
            return authorized
              ? Response.json(identity())
              : Response.json({ error: "Unauthorized" }, { status: 401 });
          }
          return Response.json(envelope());
        });
      vi.stubGlobal("fetch", fetchMock);
      const { result } = renderHook(useCloudState);
      await settle();
      expect(result.current[0].status).toBe("guest");
      await advance(180_000);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      authorized = true;
      if (trigger === "manual") {
        await act(async () => result.current[1].refresh());
      } else {
        act(() => {
          if (trigger === "return") {
            window.dispatchEvent(new Event("blur"));
            window.dispatchEvent(new Event("focus"));
          } else {
            window.dispatchEvent(new Event("online"));
          }
        });
        await settle();
      }
      expect(result.current[0].account?.sub).toBe("user-a");
      expect(result.current[0].status).toBe("synced");
      expect(
        fetchMock.mock.calls.filter(([input]) => String(input).endsWith("/me"))
      ).toHaveLength(2);
    }
  );

  it("keeps equivalent scalar and nested edits synced without creating a mutation", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (options?.method === "PUT")
          return Response.json(JSON.parse(String(options.body)));
        return Response.json({
          ...envelope(),
          state: {
            ...envelope().state,
            checkedMap: { "2026-LG": { "game-1": true } }
          }
        });
      });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(useCloudState);
    await settle();
    const saved = readLocal("user-a")?.envelope;
    act(() =>
      result.current[1].edit(state => ({ ...state, rowCount: state.rowCount }))
    );
    expect(result.current[0].status).toBe("synced");
    expect(readLocal("user-a")?.envelope).toEqual(saved);
    act(() =>
      result.current[1].edit(state => ({
        ...state,
        colors: { ...state.colors },
        series: [...state.series],
        checked: { ...state.checked },
        checkedMap: Object.fromEntries(
          Object.entries(state.checkedMap ?? {}).map(([key, checked]) => [
            key,
            { ...checked }
          ])
        )
      }))
    );
    expect(result.current[0].status).toBe("synced");
    expect(readLocal("user-a")?.envelope).toEqual(saved);
    await advance();
    expect(
      fetchMock.mock.calls.filter(([, options]) => options?.method === "PUT")
    ).toHaveLength(0);
  });

  it("adopts the newer remote winner returned by a direct upload", async () => {
    const winner = envelope(11, "2026-09-05T10:02:00.000Z", "other-device");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) {
          return Response.json(identity());
        }
        if (options?.method === "PUT") {
          return Response.json(winner);
        }
        return Response.json(envelope());
      });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(useCloudState);
    await settle();
    act(() => result.current[1].edit(state => ({ ...state, rowCount: 8 })));
    await advance();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.lastCall?.[1]?.method).toBe("PUT");
    expect(result.current[0].state.rowCount).toBe(11);
    expect(readLocal("user-a")?.envelope).toEqual(winner);
    expect(result.current[0].status).toBe("synced");
  });

  it.each(["unavailable", "invalid"])(
    "retries an initially %s identity on the next visible poll",
    async failure => {
      let identityReads = 0;
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockImplementation(async input => {
          if (String(input).endsWith("/me")) {
            identityReads += 1;
            if (identityReads === 1) {
              return failure === "unavailable"
                ? Response.json({ error: "Unavailable" }, { status: 503 })
                : Response.json({ sub: "user-a" });
            }
            return Response.json(identity());
          }
          return Response.json(envelope());
        });
      vi.stubGlobal("fetch", fetchMock);
      const { result } = renderHook(useCloudState);
      await settle();
      expect(result.current[0].status).toBe("error");
      expect(result.current[0].account).toBeNull();
      await advance();
      expect(identityReads).toBe(2);
      expect(result.current[0].account?.sub).toBe("user-a");
      expect(result.current[0].status).toBe("synced");
    }
  );

  it("uses a rejected direct upload's server time only for the next real edit", async () => {
    const writes: StateEnvelope[] = [];
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (options?.method === "PUT") {
          const body = JSON.parse(String(options.body)) as StateEnvelope;
          writes.push(body);
          return Date.parse(body.modifiedAt) > Date.parse(NOW) + 300_000
            ? Response.json(
                { error: "clock_skew" },
                {
                  status: 409,
                  headers: { "x-server-time": NOW }
                }
              )
            : Response.json(body);
        }
        return Response.json(envelope(2, "2026-09-04T10:00:00.000Z"));
      });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(useCloudState);
    await settle();
    vi.setSystemTime("2026-09-05T11:00:00.000Z");
    act(() => result.current[1].edit(state => ({ ...state, rowCount: 5 })));
    await advance();
    const rejected = writes[0];
    expect(result.current[0].status).toBe("clock-error");
    expect(readLocal("user-a")?.envelope).toEqual(rejected);
    await advance();
    expect(writes[1]).toEqual(rejected);
    expect(result.current[0].status).toBe("clock-error");
    act(() => result.current[1].edit(state => ({ ...state, rowCount: 6 })));
    expect(readLocal("user-a")?.envelope?.modifiedAt).toBe(NOW);
    await advance();
    expect(writes).toHaveLength(3);
    expect(writes[2].state.rowCount).toBe(6);
    expect(writes[2].mutationId).not.toBe(rejected.mutationId);
    expect(result.current[0].status).toBe("synced");
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(
      fetchMock.mock.calls.filter(([input]) => String(input).endsWith("/me"))
    ).toHaveLength(1);
  });

  it("pauses sync on a state rejection without changing donation status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async input => {
        if (String(input).endsWith("/me"))
          return Response.json({ ...identity(), cloudSyncEnabled: true });
        return Response.json({ error: "Forbidden" }, { status: 403 });
      })
    );
    const { result } = renderHook(useCloudState);
    await settle();
    expect(result.current[0].account).toMatchObject({
      supporter: true,
      cloudSyncEnabled: false
    });
    expect(result.current[0].status).toBe("local");
    act(() => result.current[1].edit(state => ({ ...state, rowCount: 8 })));
    expect(result.current[0].status).toBe("local");
    expect(readLocal("user-a")?.state.rowCount).toBe(8);
  });

  it("checks once a minute, preserves 304 state, and uploads only changed local state", async () => {
    let remote = envelope();
    let etag = '"initial"';
    const unchanged = new Response(null, {
      status: 304,
      headers: { "x-server-time": "2026-09-05T10:03:00.000Z" }
    });
    const parseUnchanged = vi.spyOn(unchanged, "json");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (options?.method === "PUT") {
          remote = JSON.parse(String(options.body)) as StateEnvelope;
          etag = '"saved"';
          return Response.json(remote);
        }
        if (new Headers(options?.headers).get("If-None-Match") === etag) {
          return unchanged;
        }
        return Response.json(remote, { headers: { ETag: etag } });
      });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(useCloudState);
    await settle();
    const initialState = result.current[0].state;
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await advance(59_999);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await advance(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result.current[0].state).toBe(initialState);
    expect(parseUnchanged).not.toHaveBeenCalled();
    expect(result.current[0].status).toBe("synced");
    act(() => {
      result.current[1].edit(state => ({ ...state, rowCount: 8 }));
    });
    expect(readLocal("user-a")?.state.rowCount).toBe(8);
    expect(readLocal("user-a")?.envelope?.modifiedAt).toBe(
      "2026-09-05T10:03:00.000Z"
    );
    await advance(59_999);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await advance(1);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.lastCall?.[1]?.method).toBe("PUT");
    expect(remote.state.rowCount).toBe(8);
    expect(
      fetchMock.mock.calls.filter(([, options]) => options?.method === "PUT")
    ).toHaveLength(1);
    expect(
      fetchMock.mock.calls.filter(([input]) => String(input).endsWith("/me"))
    ).toHaveLength(1);
    await advance();
    expect(
      new Headers(fetchMock.mock.lastCall?.[1]?.headers).has("If-None-Match")
    ).toBe(false);
    expect(result.current[0].status).toBe("synced");
  });

  it("skips hidden polls and checks identity once on return, including remote account changes", async () => {
    let visible = true;
    let sub = "user-a";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() =>
      visible ? "visible" : "hidden"
    );
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity(sub));
        expect(options?.method).not.toBe("PUT");
        return Response.json(envelope(sub === "user-a" ? 2 : 11), {
          headers: { ETag: '"' + sub + '"' }
        });
      });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(useCloudState);
    await settle();
    act(() => window.dispatchEvent(new Event("focus")));
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    visible = false;
    act(() => {
      window.dispatchEvent(new Event("blur"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await advance();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    sub = "user-b";
    visible = true;
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(result.current[0].account?.sub).toBe("user-b");
    expect(result.current[0].state.rowCount).toBe(11);
    expect(
      new Headers(fetchMock.mock.lastCall?.[1]?.headers).has("If-None-Match")
    ).toBe(false);
  });

  it("preserves a newer local edit while a conditional remote read is in flight", async () => {
    const pending = deferredResponse();
    let reads = 0;
    const writes: StateEnvelope[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (options?.method === "PUT") {
          const body = JSON.parse(String(options.body)) as StateEnvelope;
          writes.push(body);
          return Response.json(body);
        }
        reads += 1;
        return reads === 1
          ? Response.json(envelope(), { headers: { ETag: '"initial"' } })
          : pending.promise;
      })
    );
    const { result } = renderHook(useCloudState);
    await settle();
    await advance();
    act(() => {
      result.current[1].edit(state => ({ ...state, rowCount: 9 }));
    });
    pending.resolve(new Response(null, { status: 304 }));
    await settle();
    expect(result.current[0].state.rowCount).toBe(9);
    expect(writes[0].state.rowCount).toBe(9);
  });

  it("does not treat a failed first upload as legacy on the next login", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, rowCount: 8 })
    );
    let remote: StateEnvelope | null = null;
    let fail = true;
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me"))
          return Response.json({
            ...identity(),
            serverTime: new Date().toISOString()
          });
        if (options?.method === "PUT") {
          remote = JSON.parse(String(options.body)) as StateEnvelope;
          if (fail) throw new Error("response lost after save");
          return Response.json(remote);
        }
        return Response.json(remote ?? { state: null });
      })
    );
    const first = renderHook(useCloudState);
    await settle();
    expect(first.result.current[0].status).toBe("error");
    act(() => {
      first.result.current[1].edit(state => ({ ...state, rowCount: 9 }));
    });
    const pending = readLocal("user-a")?.envelope;
    first.unmount();
    fail = false;
    const second = renderHook(useCloudState);
    await settle();
    expect(second.result.current[0].state.rowCount).toBe(9);
    expect(second.result.current[0].status).toBe("synced");
    expect(readLocal("user-a")?.envelope?.mutationId).toBe(pending?.mutationId);
  });

  it("preserves a future-clock edit on rejection and corrects only a subsequent user edit", async () => {
    let online = false;
    vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
    writeStored(OWNER_KEY, "user-a");
    writeStored(localKey("user-a"), {
      state: DEFAULT_STATE,
      envelope: envelope(1, "2026-09-04T10:00:00.000Z"),
      initialized: true
    });
    vi.setSystemTime("2026-09-05T11:00:00.000Z");
    const writes: StateEnvelope[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (options?.method === "PUT") {
          const body = JSON.parse(String(options.body)) as StateEnvelope;
          writes.push(body);
          return Date.parse(body.modifiedAt) > Date.parse(NOW) + 300_000
            ? Response.json({ error: "clock_skew" }, { status: 409 })
            : Response.json(body);
        }
        return Response.json(envelope(1, "2026-09-04T10:00:00.000Z"));
      })
    );
    const { result } = renderHook(useCloudState);
    act(() => {
      result.current[1].edit(state => ({ ...state, rowCount: 5 }));
    });
    online = true;
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await settle();
    expect(result.current[0].status).toBe("clock-error");
    const rejected = writes[0];
    await act(async () => {
      await result.current[1].refresh();
    });
    expect(writes[1]).toEqual(rejected);
    act(() => {
      result.current[1].edit(state => ({ ...state, rowCount: 6 }));
    });
    await advance();
    expect(result.current[0].status).toBe("synced");
    expect(writes.at(-1)?.state.rowCount).toBe(6);
    expect(Date.parse(writes.at(-1)?.modifiedAt ?? "")).toBeLessThan(
      Date.parse(rejected.modifiedAt)
    );
  });

  it("uses existing cloud state on first login and preserves the legacy recovery copy", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, rowCount: 17 })
    );
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async input =>
        Response.json(String(input).endsWith("/me") ? identity() : envelope(3))
      );
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(useCloudState);
    await settle();
    expect(result.current[0].state.rowCount).toBe(3);
    expect(result.current[0].status).toBe("synced");
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null").rowCount
    ).toBe(17);
    expect(
      Object.keys(localStorage).some(key => key.includes("legacy-backup"))
    ).toBe(true);
    expect(
      fetchMock.mock.calls.some(([, options]) => options?.method === "PUT")
    ).toBe(false);
  });

  it("does not save a computed first-visit season locally or remotely until edited", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (options?.method === "PUT")
          return Response.json(JSON.parse(String(options.body)));
        return Response.json({ state: null });
      });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(useCloudState);
    await settle();
    await advance();
    expect(result.current[0].status).toBe("synced");
    expect(localStorage.length).toBe(0);
    expect(
      fetchMock.mock.calls.filter(([, options]) => options?.method === "PUT")
    ).toHaveLength(0);
    act(() => result.current[1].edit(s => ({ ...s, season: s.season - 1 })));
    await advance();
    expect(
      fetchMock.mock.calls.filter(([, options]) => options?.method === "PUT")
    ).toHaveLength(1);
  });

  it("initializes empty cloud from guest state with credentials and account/CSRF binding", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_STATE, rowCount: 8 })
    );
    const writes: RequestInit[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (options?.method === "PUT") {
          writes.push(options);
          return Response.json(JSON.parse(String(options.body)));
        }
        return Response.json({ state: null });
      })
    );
    const { result } = renderHook(useCloudState);
    await settle();
    expect(writes).toHaveLength(1);
    expect(writes[0].credentials).toBe("include");
    expect(writes[0].headers).toMatchObject({
      "X-Account-Sub": "user-a",
      "X-CSRF-Token": "csrf-token"
    });
    expect(JSON.parse(String(writes[0].body)).state.rowCount).toBe(8);
    expect(result.current[0].status).toBe("synced");
  });

  it("keeps an in-flight newer edit pending until the next minute", async () => {
    let remote = envelope();
    const pending = deferredResponse();
    const writes: StateEnvelope[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me"))
          return Response.json({
            ...identity(),
            serverTime: new Date().toISOString()
          });
        if (options?.method === "PUT") {
          const body = JSON.parse(String(options.body)) as StateEnvelope;
          writes.push(body);
          if (writes.length === 1) return pending.promise;
          remote = body;
          return Response.json(body);
        }
        return Response.json(remote);
      })
    );
    const { result } = renderHook(useCloudState);
    await settle();
    await advance(1);
    act(() => {
      result.current[1].edit(state => ({ ...state, rowCount: 4 }));
    });
    await advance(59_998);
    expect(writes).toHaveLength(0);
    expect(readLocal("user-a")?.state.rowCount).toBe(4);
    await advance(1);
    expect(writes).toHaveLength(1);
    act(() => {
      result.current[1].edit(state => ({ ...state, rowCount: 9 }));
    });
    remote = writes[0];
    pending.resolve(Response.json(remote));
    await settle();
    expect(result.current[0].state.rowCount).toBe(9);
    expect(result.current[0].status).toBe("pending");
    expect(writes).toHaveLength(1);
    await advance(59_999);
    expect(writes).toHaveLength(1);
    await advance(1);
    expect(writes.at(-1)?.state.rowCount).toBe(9);
    expect(writes[0].mutationId).not.toBe(writes.at(-1)?.mutationId);
  });

  it("rechecks an expired cached session before retrying its persisted edit", async () => {
    let authorized = true;
    let remote = envelope();
    const writes: StateEnvelope[] = [];
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async (input, options) => {
        if (!authorized)
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (options?.method === "PUT") {
          remote = JSON.parse(String(options.body)) as StateEnvelope;
          writes.push(remote);
          return Response.json(remote);
        }
        return Response.json(remote, { headers: { ETag: '"initial"' } });
      });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(useCloudState);
    await settle();
    act(() => result.current[1].edit(state => ({ ...state, rowCount: 8 })));
    const pending = readLocal("user-a")?.envelope;
    authorized = false;
    await advance();
    expect(result.current[0].status).toBe("expired");
    expect(result.current[0].account).toBeNull();
    expect(writes).toHaveLength(0);
    expect(readLocal("user-a")?.envelope).toEqual(pending);
    const requestsAfterExpiry = fetchMock.mock.calls.length;
    await advance(180_000);
    expect(fetchMock).toHaveBeenCalledTimes(requestsAfterExpiry);
    authorized = true;
    act(() => {
      window.dispatchEvent(new Event("blur"));
      window.dispatchEvent(new Event("focus"));
    });
    await settle();
    expect(
      fetchMock.mock.calls.filter(([input]) => String(input).endsWith("/me"))
    ).toHaveLength(2);
    expect(writes[0]).toEqual(pending);
    expect(result.current[0].status).toBe("synced");
  });

  it("preserves an offline edit across session expiry and retries the same mutation", async () => {
    writeStored(OWNER_KEY, "user-a");
    writeStored(localKey("user-a"), {
      state: DEFAULT_STATE,
      envelope: envelope(1),
      initialized: true
    });
    let authorized = false;
    let online = false;
    vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
    const writes: StateEnvelope[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me"))
          return authorized
            ? Response.json(identity())
            : Response.json({ error: "Unauthorized" }, { status: 401 });
        if (options?.method === "PUT") {
          const body = JSON.parse(String(options.body)) as StateEnvelope;
          writes.push(body);
          return Response.json(body);
        }
        return Response.json(envelope(1, "2026-09-04T10:00:00.000Z"));
      })
    );
    const first = renderHook(useCloudState);
    act(() => {
      first.result.current[1].edit(state => ({ ...state, rowCount: 7 }));
    });
    const saved = readLocal("user-a")?.envelope;
    online = true;
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await settle();
    expect(first.result.current[0].status).toBe("expired");
    expect(writes).toHaveLength(0);
    first.unmount();
    authorized = true;
    const second = renderHook(useCloudState);
    await settle();
    expect(second.result.current[0].state.rowCount).toBe(7);
    expect(writes[0].mutationId).toBe(saved?.mutationId);
    expect(writes[0].modifiedAt).toBe(saved?.modifiedAt);
  });

  it("rechecks identity after account_changed without uploading account A data to B", async () => {
    let sub = "user-a";
    const writes: { sub: string | null; state: StateEnvelope }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity(sub));
        if (options?.method === "PUT") {
          writes.push({
            sub: new Headers(options.headers).get("X-Account-Sub"),
            state: JSON.parse(String(options.body)) as StateEnvelope
          });
          sub = "user-b";
          return Response.json({ error: "account_changed" }, { status: 409 });
        }
        return Response.json(
          envelope(sub === "user-a" ? 2 : 11, "2026-09-04T10:00:00.000Z")
        );
      })
    );
    const { result } = renderHook(useCloudState);
    await settle();
    act(() => {
      result.current[1].edit(state => ({ ...state, rowCount: 6 }));
    });
    await advance();
    expect(result.current[0].account?.sub).toBe("user-b");
    expect(result.current[0].state.rowCount).toBe(11);
    expect(writes).toHaveLength(1);
    expect(writes[0].sub).toBe("user-a");
    expect(readLocal("user-a")?.state.rowCount).toBe(6);
  });

  it("ignores an in-flight response after logout even when fetch does not honor abort", async () => {
    const pending = deferredResponse();
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async input => {
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (String(input).endsWith("/logout"))
          return Response.json({ ok: true });
        return pending.promise;
      })
    );
    const { result } = renderHook(useCloudState);
    await settle();
    await act(async () => {
      await result.current[1].logout();
    });
    pending.resolve(Response.json(envelope(44)));
    await settle();
    expect(result.current[0].account).toBeNull();
    expect(result.current[0].status).toBe("guest");
    expect(result.current[0].state.rowCount).toBe(DEFAULT_STATE.rowCount);
  });

  it("rejects invalid cloud state and keeps a rejected clock-skew mutation unchanged", async () => {
    let invalid = true;
    const writes: StateEnvelope[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (input, options) => {
        if (String(input).endsWith("/me")) return Response.json(identity());
        if (options?.method === "PUT") {
          writes.push(JSON.parse(String(options.body)) as StateEnvelope);
          return Response.json({ error: "clock_skew" }, { status: 409 });
        }
        return Response.json(
          invalid
            ? { ...envelope(), state: { season: "invalid" } }
            : { state: null }
        );
      })
    );
    const { result } = renderHook(useCloudState);
    await settle();
    expect(result.current[0].status).toBe("error");
    expect(writes).toHaveLength(0);
    // Clock-skew rejection applies to an actual edit, not an untouched default.
    act(() => result.current[1].edit(state => ({ ...state, rowCount: 2 })));
    invalid = false;
    await act(async () => {
      await result.current[1].refresh();
    });
    expect(result.current[0].status).toBe("clock-error");
    await advance(5000);
    await act(async () => {
      await result.current[1].refresh();
    });
    expect(writes[1]).toEqual(writes[0]);
  });
});

describe("official result reconciliation during cloud startup", () => {
  const manual: Game = {
    gameKey: "custom-home",
    date: "2026-04-07",
    homeTeam: "HANWHA",
    awayTeam: "LG",
    seriesType: "REGULAR_SEASON",
    homeScore: 3,
    awayScore: 2
  };
  const official: Game = { ...manual, gameKey: "official-home", homeScore: 5 };
  const games = [official];

  it.each([false, true])(
    "uses the phone's newer checks before any migration write (offline first: %s)",
    async offlineFirst => {
      const pc = envelope(1, "2026-09-03T12:00:00.000Z", "pc");
      pc.state = {
        ...DEFAULT_STATE,
        season: 2026,
        customGames: [manual],
        checked: {}
      };
      writeStored(OWNER_KEY, "user-a");
      writeStored(localKey("user-a"), {
        state: pc.state,
        envelope: pc,
        initialized: true
      });
      let server: StateEnvelope = {
        ...pc,
        modifiedAt: "2026-09-04T12:00:00.000Z",
        mutationId: "phone",
        state: {
          ...pc.state,
          checked: { "custom-home": true, "untouched-phone": true }
        }
      };
      const waiting = deferredResponse();
      const puts: StateEnvelope[] = [];
      let fail = offlineFirst;
      vi.stubGlobal(
        "fetch",
        vi.fn<typeof fetch>(async (input, opts) => {
          if (String(input).endsWith("/me")) return Response.json(identity());
          if (opts?.method === "PUT") {
            server = JSON.parse(String(opts.body)) as StateEnvelope;
            puts.push(server);
            return Response.json(server);
          }
          if (fail) return Response.error();
          return waiting.promise.then(() => Response.json(server));
        })
      );
      const { result } = renderHook(() => {
        const [state, actions, cloud, store] = useAppState();
        return {
          view: useCustomGameSync(
            games,
            state,
            actions.reconcileOfficialGames,
            cloud.account?.sub
          ),
          cloud,
          store
        };
      });
      await settle();
      expect(puts).toHaveLength(0);
      expect(readLocal("user-a")?.envelope?.mutationId).toBe("pc");
      expect(result.current.view.allGames).toEqual(games);
      expect(result.current.view.displayState.customGames).toEqual([]);
      expect(result.current.cloud.state.customGames).toEqual([manual]);
      if (offlineFirst) {
        expect(result.current.cloud.status).toBe("error");
        act(() => window.dispatchEvent(new Event("offline")));
        expect(result.current.cloud.status).toBe("offline");
        expect(readLocal("user-a")?.envelope?.mutationId).toBe("pc");
        fail = false;
        act(() => window.dispatchEvent(new Event("online")));
        await settle();
      }
      waiting.resolve(Response.json(null));
      await settle();
      await advance();
      expect(result.current.cloud.status).toBe("synced");
      expect(puts).toHaveLength(1);
      expect(server.state.checked).toEqual({
        "official-home": true,
        "untouched-phone": true
      });
      expect(server.state.customGames).toEqual([]);
      expect(result.current.view.displayState.checked).toEqual(
        server.state.checked
      );
    }
  );
  it.each(["expired", "offline", "error"] as const)(
    "persists explicit official checkbox edits and later changes in %s",
    async status => {
      const pc = envelope(1, "2026-09-03T12:00:00.000Z", "pc");
      pc.state = {
        ...DEFAULT_STATE,
        season: 2026,
        team: "HANWHA",
        customGames: [manual],
        checked: { [manual.gameKey]: true },
        attendedGameKeys: [manual.gameKey, "untouched"]
      };
      writeStored(OWNER_KEY, "user-a");
      writeStored(localKey("user-a"), {
        state: pc.state,
        envelope: pc,
        initialized: true
      });
      vi.spyOn(navigator, "onLine", "get").mockReturnValue(
        status !== "offline"
      );
      const network = vi.fn<typeof fetch>(async () =>
        Response.json({}, { status: status === "expired" ? 401 : 503 })
      );
      vi.stubGlobal("fetch", network);
      const useScenario = () => {
        const [state, actions, cloud] = useAppState();
        const view = useCustomGameSync(
          games,
          state,
          actions.reconcileOfficialGames,
          cloud.account?.sub
        );
        return { view, actions, cloud };
      };
      const first = renderHook(useScenario);
      await settle();
      expect(first.result.current.cloud.status).toBe(status);
      expect(readLocal("user-a")?.envelope?.mutationId).toBe("pc");
      const { view, actions } = first.result.current;
      const later = Array.from({ length: 30 }, (_, i) => `later-${i}`);
      const keys = [official.gameKey, ...later];
      let change: ReturnType<typeof actions.toggleChecked>;
      act(() => {
        change = actions.toggleChecked(
          official.gameKey,
          keys,
          true,
          [],
          view.matches
        );
      });
      expect(change?.checked).toBe(false);
      expect(readLocal("user-a")?.state.checked).toEqual({});
      expect(readLocal("user-a")?.state.customGames).toEqual([]);
      act(() => expect(change?.restore()).toBe(true));
      expect(readLocal("user-a")?.state.checked).toEqual({
        [official.gameKey]: true
      });
      act(() =>
        first.result.current.actions.toggleAttendance(
          official.gameKey,
          first.result.current.view.matches
        )
      );
      expect(readLocal("user-a")?.state.attendedGameKeys).toEqual([
        "untouched"
      ]);
      act(() => {
        for (const key of later) actions.toggleChecked(key, keys);
        actions.setAwaySame(false);
      });
      first.unmount();
      const reopened = renderHook(useScenario);
      await settle();
      expect(reopened.result.current.cloud.status).toBe(status);
      expect(reopened.result.current.view.displayState.awaySame).toBe(false);
      expect(reopened.result.current.view.displayState.checked).toEqual(
        Object.fromEntries(keys.map(key => [key, true]))
      );
      expect(reopened.result.current.view.displayState.customGames).toEqual([]);
      expect(
        reopened.result.current.view.displayState.attendedGameKeys
      ).toEqual(["untouched"]);
      expect(
        network.mock.calls.some(([, opts]) => opts?.method === "PUT")
      ).toBe(false);
    }
  );
});
