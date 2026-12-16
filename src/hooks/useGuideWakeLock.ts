import { useEffect, useState } from "react";

type Status = "idle" | "requesting" | "active" | "unavailable";

export function useGuideWakeLock(enabled: boolean, inGuide: boolean) {
  const [status, setStatus] = useState<Status>("idle");
  const supported =
    window.isSecureContext && typeof navigator.wakeLock?.request === "function";

  useEffect(() => {
    if (!enabled || !inGuide || !supported) return;

    let version = 0;
    let current: WakeLockSentinel | undefined;
    function release() {
      version++;
      const lock = current;
      current = undefined;
      if (lock && !lock.released) void lock.release().catch(() => {});
    }

    function onVisibility() {
      release();
      if (document.visibilityState !== "visible") {
        setStatus("idle");
        return;
      }

      const attempt = version;
      setStatus("requesting");
      void (async () => {
        try {
          const lock = await navigator.wakeLock.request("screen");
          if (attempt !== version || document.visibilityState !== "visible") {
            if (!lock.released) await lock.release();
            return;
          }
          if (lock.released) {
            setStatus("unavailable");
            return;
          }
          current = lock;
          lock.addEventListener(
            "release",
            () => {
              if (current !== lock) return;
              current = undefined;
              setStatus(
                document.visibilityState === "visible" ? "unavailable" : "idle"
              );
            },
            { once: true }
          );
          setStatus("active");
        } catch {
          if (attempt === version) setStatus("unavailable");
        }
      })();
    }

    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      release();
    };
  }, [enabled, inGuide, supported]);

  return { supported, status: enabled && inGuide ? status : "idle" };
}
