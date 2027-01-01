import { useState } from "react";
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

const REGULAR_SEASON_GAMES = 144;

type Props = ScarfDetails & {
  palette?: PaletteSettings;
  previewOnly?: boolean;
  scopedEmptyRows?: number;
  colors: ScarfColors;
  awaySame: boolean;
  showCancelLegend?: boolean;
  attendance?: ScarfDetails["record"];
};

export function ScarfHorizontal({
  palette,
  previewOnly,
  venue,
  scopedEmptyRows,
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
  const hasRegular = series.includes("REGULAR_SEASON");
  const emptyCount = hasRegular
    ? venue && venue !== "all"
      ? (scopedEmptyRows ?? 0)
      : Math.max(0, REGULAR_SEASON_GAMES - rows.length)
    : 0;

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
      <div className={s.scarf}>
        {rows.map(r => (
          <div
            key={r.rowKey}
            className={s.col}
            style={{ background: r.color }}
          />
        ))}
        {emptyCount > 0 &&
          Array.from({ length: emptyCount }, (_, i) => (
            <div key={`empty-${i}`} className={`${s.col} ${s.empty}`} />
          ))}
      </div>

      <Legend items={legend} />
    </Section>
  );
}
