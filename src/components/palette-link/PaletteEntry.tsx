import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode
} from "react";
import { Button, Section, SectionHeader } from "@fleetia/lagrange";
import { useAppState } from "../../hooks/useAppState";
import { useAvailableSeasons } from "../../hooks/useAvailableSeasons";
import { scarfColorsOf } from "../../utils/scarfColors";
import { useKboData } from "../../hooks/useKboData";
import { useScarfData } from "../../hooks/useScarfData";
import {
  applyPalette,
  readPaletteLink,
  type PaletteLink
} from "../../utils/paletteLink";
import type { PaletteSettings } from "../../cloud/validation";
import { TEAM_NAMES } from "../../constants/teams";
import { ScarfHorizontal } from "../scarf-horizontal/ScarfHorizontal";
import * as app from "../../App.css";
import * as s from "./PaletteLink.css";

import { venueSuffix } from "../../utils/venue";
import { horizontalRemainder } from "../../utils/horizontalRemainder";
import { koreaDate } from "../../utils/seasonCalendar";
import { regularSchedule } from "../../utils/regularSchedule";

type Model = ReturnType<typeof useAppState>;
type Route = PaletteLink | { kind: "accept"; palette: PaletteSettings };
const currentLink = () => readPaletteLink(window.location.hash);
function removeFragment() {
  if (window.location.hash.startsWith("#palette="))
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search
    );
}
export function PaletteEntry({
  children
}: {
  children: (model: Model) => ReactNode;
}) {
  const [route, setRoute] = useState<Route>(currentLink);
  useEffect(() => {
    const update = () => setRoute(currentLink());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const dismiss = useCallback(() => {
    removeFragment();
    setRoute({ kind: "none" });
  }, []);
  if (route.kind === "invalid")
    return (
      <main className={app.app}>
        <h1 className={app.title}>크보니트</h1>
        <p role="alert">
          올바르지 않은 배색 링크예요. 내 설정은 바뀌지 않았어요.
        </p>
        <Button onClick={dismiss}>내 설정으로 돌아가기</Button>
      </main>
    );
  // Do not even start the account/guest store in preview: its normal start-up
  // can migrate legacy storage or synchronize a pending cloud envelope.
  if (route.kind === "preview")
    return (
      <SeasonPreview
        key={JSON.stringify(route.palette)}
        palette={route.palette}
        cancel={dismiss}
        accept={() => {
          removeFragment();
          setRoute({ kind: "accept", palette: route.palette });
        }}
      />
    );
  return (
    <PersonalWorkspace
      pending={route.kind === "accept" ? route.palette : undefined}
      done={dismiss}
    >
      {children}
    </PersonalWorkspace>
  );
}
function PersonalWorkspace({
  pending,
  done,
  children
}: {
  pending?: PaletteSettings;
  done: () => void;
  children: (model: Model) => ReactNode;
}) {
  const model = useAppState();
  const [, , cloud, store] = model;
  const applied = useRef<PaletteSettings | undefined>(undefined);
  // Wait for the recipient's own state, not the default/guest snapshot that
  // briefly exists before account resolution and the initial download.
  useEffect(() => {
    if (
      !pending ||
      applied.current === pending ||
      !["guest", "local", "synced"].includes(cloud.status)
    )
      return;
    applied.current = pending;
    store.edit(prev => applyPalette(prev, pending));
    done();
  }, [pending, cloud.status, store, done]);
  if (!pending) return children(model);
  const blocked = ["error", "offline", "expired", "clock-error"].includes(
    cloud.status
  );
  return (
    <main className={app.app}>
      <h1 className={app.title}>배색 적용</h1>
      <p role="status">
        {blocked
          ? "내 기록을 확인할 수 없어 배색을 적용하지 않았어요."
          : "내 기록을 불러오고 있어요."}
      </p>
      <div className={s.choices}>
        {blocked && (
          <Button onClick={() => void store.refresh()}>다시 시도</Button>
        )}
        <Button variant="secondary" onClick={done}>
          내 설정으로 돌아가기
        </Button>
      </div>
    </main>
  );
}
type PreviewProps = {
  palette: PaletteSettings;
  accept: () => void;
  cancel: () => void;
};
function SeasonPreview(props: PreviewProps) {
  const { years, loading } = useAvailableSeasons();
  if (!loading && years.includes(props.palette.season))
    return <SharedPreview {...props} />;
  return (
    <main className={app.app}>
      <h1 className={app.title}>공유받은 배색</h1>
      <p role={loading ? "status" : "alert"}>
        {loading
          ? "시즌을 확인하고 있어요."
          : "아직 지원하지 않는 시즌이에요. 내 설정은 바뀌지 않았어요."}
      </p>
      <Button onClick={props.cancel}>내 설정으로 돌아가기</Button>
    </main>
  );
}
function SharedPreview({
  palette: p,
  accept,
  cancel
}: {
  palette: PaletteSettings;
  accept: () => void;
  cancel: () => void;
}) {
  const { games, isLoading, error, unpublished } = useKboData(p.season);
  const colors = scarfColorsOf(p);
  const { scarfRows, regularPlayedRows, wins, draws, losses, cancels } =
    useScarfData(
      games,
      p.team,
      p.series,
      colors,
      p.rowMode,
      p.rowCount,
      p.cancelRowCount,
      p.venue
    );
  const today = koreaDate();
  const schedule = regularSchedule(games, p.team, today, games, p.venue);
  const hasSchedule =
    !isLoading &&
    !error &&
    p.series.includes("REGULAR_SEASON") &&
    games.some(g => g.seriesType === "REGULAR_SEASON") &&
    p.season >= Number(today.slice(0, 4));
  const modes = {
    perGame: "경기",
    perScore: "득점",
    perOpScore: "득점/실점",
    perDiff: "점수 차이"
  };
  const series = {
    PRESEASON: "시범",
    REGULAR_SEASON: "정규",
    POSTSEASON: "포스트"
  };
  return (
    <main className={app.app}>
      <h1 className={app.title}>공유받은 배색</h1>
      <Section className={s.panel} aria-label="공유 배색 설정">
        <SectionHeader
          title={p.season + " · " + TEAM_NAMES[p.team] + venueSuffix(p.venue)}
          headingVariant="subsection"
          rule="none"
        />
        <p>
          {p.series.map(v => series[v]).join(" · ")} · {modes[p.rowMode]}당{" "}
          {p.rowCount}줄 · 취소 {p.cancelRowCount}줄
        </p>
        {isLoading ? (
          <p>패턴을 불러오는 중이에요.</p>
        ) : error ? (
          <p role="status">{error}</p>
        ) : unpublished ? (
          <p role="status">{p.season} 시즌은 아직 시작 전이에요.</p>
        ) : null}
        <ScarfHorizontal
          venue={p.venue}
          remainder={horizontalRemainder(
            hasSchedule ? schedule.remaining : 0,
            schedule.played,
            regularPlayedRows,
            p.rowMode,
            p.rowCount
          )}
          previewOnly
          season={p.season}
          team={p.team}
          series={p.series}
          rows={scarfRows}
          record={{ wins, draws, losses, cancels }}
          colors={colors}
          awaySame={p.awaySame}
          showCancelLegend={p.cancelRowCount > 0}
        />
        <p className={s.feedback}>
          내 뜨개 기록은 그대로 두고 배색과 줄 수 설정만 가져와요.
        </p>
        <div className={s.choices}>
          <Button
            disabled={isLoading || !!error || unpublished}
            onClick={accept}
          >
            이 배색으로 뜨기
          </Button>
          <Button variant="secondary" onClick={cancel}>
            내 설정으로 돌아가기
          </Button>
        </div>
      </Section>
    </main>
  );
}
