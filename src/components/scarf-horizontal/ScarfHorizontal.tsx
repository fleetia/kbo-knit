import { useMemo, useState } from "react";
import { Button, Section, SectionHeader, Text } from "@fleetia/lagrange";

import type { PaletteSettings } from "../../cloud/validation";
import { PaletteCopyButton } from "../palette-link/PaletteCopyButton";
import * as paletteStyles from "../palette-link/PaletteLink.css";
import { saveScarf, type ScarfDetails } from "./scarfImage";
import type { ScarfColors } from "../../types/game.types";
import { buildLegend } from "../../utils/legendUtils";
import { Legend } from "../legend/Legend";
import * as s from "./ScarfHorizontal.css";

import { venueSuffix } from "../../utils/venue";

import { useCurrentRow } from "../../hooks/useCurrentRow";
import { useProgress } from "../../hooks/useProgress";
import type { HorizontalRemainder } from "../../utils/horizontalRemainder";
const NO_CHECKS: Record<string, boolean> = {};

type Props = ScarfDetails & {
  palette?: PaletteSettings;
  previewOnly?: boolean;
  checked?: Record<string, boolean>;
  remainder: HorizontalRemainder;
  colors: ScarfColors;
  awaySame: boolean;
  showCancelLegend?: boolean;
  attendance?: ScarfDetails["record"];
};

export function ScarfHorizontal({
  palette,
  previewOnly,
  venue,
  checked = NO_CHECKS,
  remainder,
  rows,
  colors,
  awaySame,
  series,
  showCancelLegend,
  team,
  season,
  record,
  attendance
}: Props) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const legend = buildLegend(colors, awaySame, showCancelLegend);
  const attendedCount = attendance
    ? attendance.wins +
      attendance.draws +
      attendance.losses +
      attendance.cancels
    : 0;
  const { currentRow } = useCurrentRow(rows, checked);
  const { doneCount, percentage } = useProgress(rows, checked);
  const totalSlots = rows.length + remainder.rows;
  // Group equal adjacent colours. Allocating a fixed pixel width to each of
  // thousands of individual rows can push the last stripe past the progress mark.
  const stripes = useMemo(() => {
    const groups: { key: string; color: string; count: number }[] = [];
    for (const row of rows) {
      const last = groups.at(-1);
      if (last?.color === row.color) last.count++;
      else groups.push({ key: row.rowKey, color: row.color, count: 1 });
    }
    return groups;
  }, [rows]);

  async function handleSave() {
    setSaving(true);
    setFailed(false);
    try {
      await saveScarf(
        { rows, season, team, venue, series, record, attendedCount },
        legend
      );
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section aria-label="가로 미리보기" className={s.container}>
      <SectionHeader
        title={"가로 미리보기" + venueSuffix(venue)}
        headingVariant="subsection"
        rule="none"
        aside={
          !previewOnly && (
            <div className={paletteStyles.actions}>
              <Button
                type="button"
                variant="secondary"
                size="compact"
                disabled={saving}
                onClick={handleSave}
              >
                이미지로 저장
              </Button>
              {palette && <PaletteCopyButton palette={palette} />}
            </div>
          )
        }
      />
      {attendance && attendedCount > 0 && (
        <Text as="p" variant="caption">
          직관 {attendedCount}경기 · {attendance.wins}승{" "}
          {attendance.draws > 0 && `${attendance.draws}무 `}
          {attendance.losses}패
          {attendance.cancels > 0 && ` · 취소 ${attendance.cancels}`}
        </Text>
      )}
      {failed && (
        <p role="alert">이미지를 저장하지 못했어요. 다시 시도해 주세요.</p>
      )}
      <div className={s.scarf} aria-hidden="true">
        {stripes.map(stripe => (
          <div
            key={stripe.key}
            className={s.col}
            style={{ background: stripe.color, flexGrow: stripe.count }}
          />
        ))}
        {remainder.rows > 0 && (
          <div
            className={`${s.col} ${s.empty}`}
            style={{ flexGrow: remainder.rows }}
          />
        )}
      </div>
      {!previewOnly && doneCount > 0 && (
        <>
          <div className={s.track} aria-hidden="true">
            <div
              className={s.fill}
              style={{ width: `${(currentRow / totalSlots) * 100}%` }}
            />
          </div>
          <p className={s.caption}>
            {currentRow > 0
              ? `${currentRow.toLocaleString("ko-KR")}단까지 떴어요`
              : "첫 단은 아직 뜨지 않았어요"}{" "}
            · {remainder.rows > 0 ? "지금까지 나온 단의 " : ""}
            {percentage}%
          </p>
        </>
      )}
      {remainder.games > 0 && (
        <p className={s.hint}>
          남은 정규시즌 {remainder.games}경기 ·{" "}
          {remainder.unknown
            ? "첫 경기 후 예상 단수 표시"
            : `${remainder.estimated ? "예상 " : ""}${remainder.rows.toLocaleString("ko-KR")}단`}
        </p>
      )}

      <Legend items={legend} />
    </Section>
  );
}
