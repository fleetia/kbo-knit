import { useCallback, useEffect, useState } from "react";
import type { Game, KboData } from "../types/game.types";
import { expectedMissingSeason } from "../utils/seasonCalendar";

type Result = {
  season: number;
  attempt: number;
  games: Game[];
  unpublished: boolean;
  error: string | null;
};
const emptyGames: Game[] = [];

export function useKboData(season: number) {
  const [result, setResult] = useState<Result>();
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(n => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      let games: Game[] = [];
      let unpublished = false;
      let error: string | null = null;
      try {
        const res = await fetch(
          `/data/${season}.json?updatedAt=${Date.now()}`,
          {
            cache: "no-store",
            signal: controller.signal
          }
        );
        const htmlFallback =
          res.status === 200 &&
          /^text\/html(?:\s*;|$)/i.test(res.headers.get("content-type") ?? "");
        unpublished =
          expectedMissingSeason(season) &&
          (res.status === 403 || res.status === 404 || htmlFallback);
        if (!unpublished) {
          if (!res.ok) throw new Error();
          const data: KboData = await res.json();
          if (data.season !== season || !Array.isArray(data.games))
            throw new Error();
          games = data.games;
        }
      } catch {
        error = `${season}년 경기 데이터를 불러오지 못했어요.`;
      }
      if (!controller.signal.aborted)
        setResult({ season, attempt, games, error, unpublished });
    }
    void load();
    return () => controller.abort();
  }, [season, attempt]);

  const current =
    result?.season === season && result.attempt === attempt
      ? result
      : undefined;
  return {
    games: current?.games ?? emptyGames,
    error: current?.error ?? null,
    unpublished: current?.unpublished ?? false,
    isLoading: !current,
    retry
  };
}
