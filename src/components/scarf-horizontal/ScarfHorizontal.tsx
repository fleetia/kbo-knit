import { useRef, useState } from "react";
import { Button, Section, SectionHeader } from "@fleetia/lagrange";

import { saveScarf, type ScarfDetails } from "./scarfImage";
import type { ScarfColors } from "../../types/game.types";
import { buildLegend } from "../../utils/legendUtils";
import { Legend } from "../legend/Legend";
import * as s from "./ScarfHorizontal.css";

const REGULAR_SEASON_GAMES = 144;

type Props = ScarfDetails & {
  colors: ScarfColors;
  awaySame: boolean;
  showCancelLegend?: boolean;
};

export function ScarfHorizontal({
  rows,
  colors,
  awaySame,
  series,
  showCancelLegend,
  team,
  season,
  record
}: Props) {
  const previewRef = useRef<HTMLElement>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const legend = buildLegend(colors, awaySame, showCancelLegend);
  const hasRegular = series.includes("REGULAR_SEASON");
  const emptyCount = hasRegular
    ? Math.max(0, REGULAR_SEASON_GAMES - rows.length)
    : 0;

  async function handleSave() {
    const preview = previewRef.current;
    if (!preview) return;
    setSaving(true);
    setFailed(false);
    try {
      const { color, borderTopColor, fontFamily } = getComputedStyle(preview);
      await saveScarf({ rows, season, team, series, record }, legend, {
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        color,
        borderColor: borderTopColor,
        fontFamily
      });
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      ref={previewRef}
      aria-label="가로 미리보기"
      className={s.container}
    >
      <SectionHeader
        title="가로 미리보기"
        headingVariant="subsection"
        rule="none"
        aside={
          <Button
            type="button"
            variant="secondary"
            size="compact"
            disabled={saving}
            onClick={handleSave}
          >
            이미지로 저장
          </Button>
        }
      />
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
