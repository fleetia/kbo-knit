import { useEffect, useState } from "react";
import { bundledSeasons, isSupportedSeason } from "../utils/availableSeasons";
export function useAvailableSeasons() {
  const [years, setYears] = useState(bundledSeasons);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/data/seasons.json", {
      signal: controller.signal,
      cache: "no-cache"
    })
      .then(async response => {
        if (!response.ok) return;
        const data: unknown = await response.json();
        if (!controller.signal.aborted && Array.isArray(data))
          setYears(
            [
              ...new Set([...bundledSeasons, ...data.filter(isSupportedSeason)])
            ].sort((a, b) => b - a)
          );
      })
      .catch(() => {
        /* Offline and older deployments retain bundled season choices. */
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);
  return { years, loading };
}
