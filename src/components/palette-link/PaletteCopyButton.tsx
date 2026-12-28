import { Button } from "@fleetia/lagrange";
import { useEffect, useState } from "react";
import type { PaletteSettings } from "../../cloud/validation";
import { paletteUrl } from "../../utils/paletteLink";

export function PaletteCopyButton({ palette }: { palette: PaletteSettings }) {
  const [status, setStatus] = useState<"idle" | "ok" | "failed">("idle");
  useEffect(() => {
    if (status === "idle") return;
    const timeout = window.setTimeout(() => setStatus("idle"), 4000);
    return () => window.clearTimeout(timeout);
  }, [status]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(paletteUrl(palette, location.href));
      setStatus("ok");
    } catch {
      setStatus("failed");
    }
  }
  return (
    <>
      <Button type="button" variant="secondary" size="compact" onClick={copy}>
        배색 링크 복사
      </Button>
      {status === "ok" && <span role="status">링크를 복사했어요.</span>}
      {status === "failed" && (
        <span role="alert">
          링크를 복사하지 못했어요. 클립보드 권한을 확인해 주세요.
        </span>
      )}
    </>
  );
}
