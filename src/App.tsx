import { venueSuffix, progressKey } from "./utils/venue";
import { VenueFilter } from "./components/series-filter/VenueFilter";
import { horizontalRemainder } from "./utils/horizontalRemainder";
import { rowModePreviewPeriod } from "./utils/rowModePreview";
import { regularSchedule } from "./utils/regularSchedule";
import { RemainingSchedule } from "./components/remaining-schedule/RemainingSchedule";
import { useCallback, useMemo } from "react";
import { countResults } from "./utils/gameUtils";
import { PaletteEntry } from "./components/palette-link/PaletteEntry";
import { resolveRowProgress } from "./utils/rowProgress";
import {
  Button,
  SectionHeader,
  Text,
  Tabs,
  TabList,
  Tab,
  TabPanel
} from "@fleetia/lagrange";
import { CheckUndo } from "./components/check-undo/CheckUndo";
import { CloudAccount } from "./components/cloud-account/CloudAccount";
import { knittingScope, useAppState } from "./hooks/useAppState";
import { useKboData } from "./hooks/useKboData";
import { useCustomGameSync } from "./hooks/useCustomGameSync";
import { useScarfData } from "./hooks/useScarfData";
import { hasStoredValue } from "./hooks/useLocalStorage";
import type { TabKey } from "./types/game.types";
import { seasonNotStarted } from "./utils/seasonCalendar";
import { STORAGE_KEY } from "./constants/defaults";
import { OWNER_KEY } from "./cloud/storage";
import { SeasonSelector } from "./components/season-selector/SeasonSelector";
import { TeamSelector } from "./components/team-selector/TeamSelector";
import { SeriesFilter } from "./components/series-filter/SeriesFilter";
import { ColorPicker } from "./components/color-picker/ColorPicker";
import { RowModeSelector } from "./components/row-mode-selector/RowModeSelector";
import { ScarfPreview } from "./components/scarf-preview/ScarfPreview";
import { ScarfHorizontal } from "./components/scarf-horizontal/ScarfHorizontal";
import { KnittingGuide } from "./components/knitting-guide/KnittingGuide";
import { RowCounter } from "./components/row-counter/RowCounter";
import { GameEditor } from "./components/game-editor/GameEditor";
import * as s from "./App.css";

const isFirstVisit = !hasStoredValue(STORAGE_KEY) && !hasStoredValue(OWNER_KEY);
const DEFAULT_TAB: TabKey = isFirstVisit ? "options" : "pattern";
const TAB_LABELS: Record<TabKey, string> = {
  pattern: "목도리 패턴",
  guide: "뜨개 가이드",
  counter: "단수 카운터",
  options: "옵션"
};

export function App() {
  return <PaletteEntry>{model => <KnittingApp model={model} />}</PaletteEntry>;
}

function KnittingApp({ model }: { model: ReturnType<typeof useAppState> }) {
  const [rawState, actions, cloud, cloudStore] = model;
  const activeTab = rawState.activeTab ?? DEFAULT_TAB;
  const { games, isLoading, error, retry, unpublished } = useKboData(
    rawState.season
  );

  const { allGames, displayState, matches, messages, dismiss } =
    useCustomGameSync(
      games,
      rawState,
      actions.reconcileOfficialGames,
      cloud.account?.sub
    );

  const {
    baseScarfRows,
    scarfRows,
    regularPlayedRows,
    rowKeys,
    wins,
    draws,
    losses,
    cancels
  } = useScarfData(
    allGames,
    rawState.team,
    rawState.series,
    actions.scarfColors,
    rawState.rowMode,
    rawState.rowCount,
    rawState.cancelRowCount,
    rawState.venue
  );

  const state = useMemo(
    () => resolveRowProgress(displayState, baseScarfRows),
    [displayState, baseScarfRows]
  );
  const attended = useMemo(
    () => new Set(state.attendedGameKeys),
    [state.attendedGameKeys]
  );
  // Base rows have one game each, in the selected team's perspective, before row expansion.
  const attendance = useMemo(
    () => countResults(baseScarfRows.filter(row => attended.has(row.gameKey))),
    [baseScarfRows, attended]
  );
  const showCancelLegend = state.cancelRowCount > 0 && cancels > 0;

  const handleToggleCheck = useCallback(
    (key: string) =>
      actions.toggleChecked(key, rowKeys, true, baseScarfRows, matches),
    [actions, rowKeys, baseScarfRows, matches]
  );

  const checkScope = JSON.stringify([cloud.account?.sub, knittingScope(state)]);

  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul"
  }).format(new Date());
  const schedule = useMemo(
    () => regularSchedule(games, state.team, today, allGames, state.venue),
    [games, state.team, today, allGames, state.venue]
  );
  const previewPeriod = rowModePreviewPeriod({
    season: state.season,
    today,
    games: allGames,
    team: state.team,
    venue: state.venue ?? "all",
    series: state.series,
    remainingRegular: schedule.remaining,
    unpublished
  });

  const optionsContent = useMemo(
    () => (
      <div className={s.optionsTab}>
        <CloudAccount snapshot={cloud} store={cloudStore} />
        <div className={s.settings}>
          <SeasonSelector value={state.season} onChange={actions.setSeason} />
          <TeamSelector value={state.team} onChange={actions.setTeam} />
          <VenueFilter value={state.venue} onChange={actions.setVenue} />
          <SeriesFilter active={state.series} onToggle={actions.toggleSeries} />
        </div>
        <ColorPicker
          cancelRows={state.cancelRowCount}
          colors={state.colors}
          awaySame={state.awaySame}
          onAwaySameChange={actions.setAwaySame}
          onColorChange={actions.setColor}
        />
        <RowModeSelector
          rows={baseScarfRows}
          previewPeriod={previewPeriod}
          loadFailed={Boolean(error)}
          mode={state.rowMode}
          count={state.rowCount}
          cancelCount={state.cancelRowCount}
          onModeChange={actions.setRowMode}
          onCountChange={actions.setRowCount}
          onCancelCountChange={actions.setCancelRowCount}
        />
      </div>
    ),
    [state, actions, cloud, cloudStore, baseScarfRows, previewPeriod, error]
  );

  const hasRows = !isLoading && !error && scarfRows.length > 0;
  const preseason =
    !isLoading &&
    !error &&
    unpublished &&
    seasonNotStarted(state.season, allGames);
  const emptyMessage =
    !isLoading && !error && !preseason && scarfRows.length === 0
      ? "진행된 경기가 없습니다."
      : null;

  const showSchedule =
    !isLoading &&
    !error &&
    state.series.includes("REGULAR_SEASON") &&
    games.some(g => g.seriesType === "REGULAR_SEASON") &&
    (schedule.remaining > 0 || Boolean(schedule.excludedUnassigned));
  const forward = {
    schedule,
    team: state.team,
    fixedRows: state.rowMode === "perGame" ? state.rowCount : null
  };

  return (
    <div className={s.app}>
      <h1 className={s.title}>크보니트</h1>
      <p className={s.subtitle}>
        경기 결과를 목도리 배색 패턴으로 만들어보세요
      </p>

      {isLoading && <p className={s.loading}>데이터 로딩 중...</p>}
      {error && (
        <div className={s.notice}>
          <p role="alert">{error}</p>
          <Button onClick={retry}>다시 시도</Button>
        </div>
      )}
      {preseason && (
        <div className={s.notice}>
          <p role="status">{state.season} 시즌은 아직 시작 전이에요</p>
          <Button onClick={() => actions.setSeason(state.season - 1)}>
            {state.season - 1} 시즌 보기
          </Button>
        </div>
      )}

      {messages.length > 0 && (
        <div>
          <div role="status">
            {messages.map((message, index) => (
              <Text as="p" key={index}>
                {message}
              </Text>
            ))}
          </div>
          <Button variant="quiet" size="compact" onClick={dismiss}>
            안내 닫기
          </Button>
        </div>
      )}

      {hasRows && (
        <>
          <ScarfHorizontal
            venue={state.venue}
            checked={state.checked}
            remainder={horizontalRemainder(
              showSchedule && state.season >= Number(today.slice(0, 4))
                ? schedule.remaining
                : 0,
              schedule.played,
              regularPlayedRows,
              state.rowMode,
              state.rowCount
            )}
            palette={state}
            team={state.team}
            season={state.season}
            record={{ wins, draws, losses, cancels }}
            attendance={attendance}
            rows={scarfRows}
            colors={actions.scarfColors}
            awaySame={state.awaySame}
            series={state.series}
            showCancelLegend={showCancelLegend}
          />

          <GameEditor
            team={state.team}
            season={state.season}
            series={state.series}
            games={games}
            customGames={state.customGames ?? []}
            onAdd={actions.addCustomGame}
            onRemove={actions.removeCustomGame}
          />
        </>
      )}

      {!isLoading && (
        <Tabs
          value={activeTab}
          onValueChange={key => actions.setActiveTab(key as TabKey)}
        >
          <TabList aria-label="뜨개 작업" className={s.tabList}>
            {Object.entries(TAB_LABELS).map(([key, label]) => (
              <Tab key={key} value={key} className={s.tab}>
                {label}
              </Tab>
            ))}
          </TabList>
          <TabPanel value="pattern" className={s.tabPanel}>
            {state.venue && state.venue !== "all" && (
              <SectionHeader
                title={TAB_LABELS.pattern + venueSuffix(state.venue)}
                headingVariant="subsection"
                rule="none"
              />
            )}
            {activeTab === "pattern" &&
              (hasRows ? (
                <CheckUndo key={checkScope} toggle={handleToggleCheck}>
                  {toggle => (
                    <ScarfPreview
                      futurePattern={
                        showSchedule ? (
                          <RemainingSchedule {...forward} />
                        ) : undefined
                      }
                      key={JSON.stringify([
                        state.season,
                        state.team,
                        state.venue,
                        [...state.series].sort()
                      ])}
                      attended={attended}
                      rows={scarfRows}
                      colors={actions.scarfColors}
                      awaySame={state.awaySame}
                      wins={wins}
                      draws={draws}
                      losses={losses}
                      cancels={cancels}
                      showCancelLegend={showCancelLegend}
                      checked={state.checked}
                      onToggleCheck={toggle}
                    />
                  )}
                </CheckUndo>
              ) : (
                !showSchedule &&
                emptyMessage && <p className={s.empty}>{emptyMessage}</p>
              ))}
            {activeTab === "pattern" && !hasRows && showSchedule && (
              <RemainingSchedule {...forward} />
            )}
          </TabPanel>
          <TabPanel value="guide" className={s.tabPanel}>
            {state.venue && state.venue !== "all" && (
              <SectionHeader
                title={TAB_LABELS.guide + venueSuffix(state.venue)}
                headingVariant="subsection"
                rule="none"
              />
            )}
            {activeTab === "guide" &&
              (hasRows ? (
                <CheckUndo key={checkScope} toggle={handleToggleCheck}>
                  {toggle => (
                    <KnittingGuide
                      printSettings={state}
                      attended={attended}
                      onToggleAttendance={gameKey =>
                        actions.toggleAttendance(gameKey, matches)
                      }
                      rows={scarfRows}
                      checked={state.checked}
                      onToggleCheck={toggle}
                    />
                  )}
                </CheckUndo>
              ) : (
                !showSchedule &&
                emptyMessage && <p className={s.empty}>{emptyMessage}</p>
              ))}
            {activeTab === "guide" && showSchedule && (
              <RemainingSchedule key={progressKey(state)} {...forward} guide />
            )}
          </TabPanel>
          <TabPanel value="counter" className={s.tabPanel}>
            {state.venue && state.venue !== "all" && (
              <SectionHeader
                title={TAB_LABELS.counter + venueSuffix(state.venue)}
                headingVariant="subsection"
                rule="none"
              />
            )}
            {activeTab === "counter" &&
              (hasRows ? (
                <CheckUndo key={checkScope} toggle={handleToggleCheck}>
                  {toggle => (
                    <RowCounter
                      attended={attended}
                      rows={scarfRows}
                      checked={state.checked}
                      onToggleCheck={toggle}
                      checkTiming={state.checkTiming ?? "start"}
                      onCheckTimingChange={actions.setCheckTiming}
                      stockinetteEnabled={state.stockinetteEnabled ?? false}
                      onStockinetteEnabledChange={actions.setStockinetteEnabled}
                      stockinetteOddKnit={state.stockinetteOddKnit ?? true}
                      onStockinetteOddKnitChange={actions.setStockinetteOddKnit}
                    />
                  )}
                </CheckUndo>
              ) : (
                emptyMessage && <p className={s.empty}>{emptyMessage}</p>
              ))}
          </TabPanel>
          <TabPanel value="options" className={s.tabPanel}>
            {activeTab === "options" && optionsContent}
          </TabPanel>
        </Tabs>
      )}

      <footer className={s.footer}>
        <div className={s.footerCredits}>
          inspired by{" "}
          <a
            className={s.footerLink}
            href="https://x.com/hook_h_"
            target="_blank"
            rel="noopener noreferrer"
          >
            뜨개일기님
          </a>
          의{" "}
          <a
            className={s.footerLink}
            href="https://x.com/hook_h_/status/2022222157271662923"
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: "underline" }}
          >
            트윗
          </a>
          <br />
          dev by{" "}
          <a className={s.footerLink} target="_blank" rel="noopener noreferrer">
            lammer
          </a>
        </div>
      </footer>
    </div>
  );
}
