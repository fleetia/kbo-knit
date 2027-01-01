import { useMemo, useState } from "react";
import { Button, Section, SectionHeader } from "@fleetia/lagrange";

import { saveScarf, type ScarfDetails } from "./scarfImage";
import type { ScarfColors } from "../../types/game.types";
import { buildLegend } from "../../utils/legendUtils";
import { Legend } from "../legend/Legend";
import * as s from "./ScarfHorizontal.css";

import { useCurrentRow } from "../../hooks/useCurrentRow";
import { useProgress } from "../../hooks/useProgress";
import type { HorizontalRemainder } from "../../utils/horizontalRemainder";

type Props = ScarfDetails & {
  colors: ScarfColors;
  checked: Record<string, boolean>;
  remainder: HorizontalRemainder;
  awaySame: boolean;
  showCancelLegend?: boolean;
};

export function ScarfHorizontal({
  rows,
  checked,
  remainder,
  colors,
  awaySame,
  series,
  showCancelLegend,
  team,
  season,
  record
}: Props) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const legend = buildLegend(colors, awaySame, showCancelLegend);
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
      await saveScarf({ rows, season, team, series, record }, legend);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section aria-label="가로 미리보기" className={s.container}>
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
      {doneCount > 0 && (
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
            · {percentage}%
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
