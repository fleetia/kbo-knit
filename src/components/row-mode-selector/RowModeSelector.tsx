import { useId, useState } from "react";
import { FieldGroup, Select, TextField } from "@fleetia/lagrange";

import { ScarfLength, type LengthEstimate } from "../scarf-length/ScarfLength";
import { isRowGauge } from "../../utils/scarfLength";
import type { RowMode } from "../../types/game.types";
import * as s from "./RowModeSelector.css";

type Props = {
  rowsPer10cm?: number;
  onGaugeChange: (value: number | undefined) => void;
  estimatedLength: LengthEstimate;
  mode: RowMode;
  count: number;
  cancelCount: number;
  onModeChange: (mode: RowMode) => void;
  onCountChange: (count: number) => void;
  onCancelCountChange: (count: number) => void;
};

const MODE_LABELS: Record<RowMode, string> = {
  perGame: "경기당",
  perScore: "득점당",
  perOpScore: "득점/실점당",
  perDiff: "점수차이당"
};

function clampCount(v: string): number {
  const n = parseInt(v, 10);
  if (isNaN(n) || n < 1) return 1;
  return Math.min(10, n);
}

function clampCancelCount(v: string): number {
  const n = parseInt(v, 10);
  if (isNaN(n) || n < 0) return 0;
  return Math.min(10, n);
}

export function RowModeSelector({
  rowsPer10cm,
  onGaugeChange,
  estimatedLength,
  mode,
  count,
  cancelCount,
  onModeChange,
  onCountChange,
  onCancelCountChange
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [cancelDraft, setCancelDraft] = useState<string | null>(null);

  const gaugeId = useId();
  const [gaugeDraft, setGaugeDraft] = useState<string | null>(null);
  const gaugeText = gaugeDraft ?? String(rowsPer10cm ?? "");
  const invalidGauge = gaugeText !== "" && !isRowGauge(Number(gaugeText));
  return (
    <FieldGroup legend="줄 수 설정" className={s.group}>
      <div className={s.row}>
        <Select
          aria-label="줄 수 계산 방식"
          value={mode}
          onChange={event => onModeChange(event.currentTarget.value as RowMode)}
        >
          {Object.entries(MODE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
        <TextField
          type="number"
          aria-label="경기 기준 줄 수"
          min={1}
          max={10}
          value={draft ?? String(count)}
          onChange={event => setDraft(event.currentTarget.value)}
          onBlur={() => {
            const clamped = clampCount(draft ?? String(count));
            onCountChange(clamped);
            setDraft(null);
          }}
          className={s.countInput}
        />
        <span>줄</span>
      </div>
      <div className={s.row}>
        <span>취소 경기</span>
        <TextField
          type="number"
          aria-label="취소 경기 줄 수"
          min={0}
          max={10}
          value={cancelDraft ?? String(cancelCount)}
          onChange={event => setCancelDraft(event.currentTarget.value)}
          onBlur={() => {
            const clamped = clampCancelCount(
              cancelDraft ?? String(cancelCount)
            );
            onCancelCountChange(clamped);
            setCancelDraft(null);
          }}
          className={s.countInput}
        />
        <span>줄 (0=숨김)</span>
      </div>
      <div className={s.gauge}>
        <label htmlFor={gaugeId}>10cm에</label>
        <TextField
          id={gaugeId}
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          aria-label="10cm에 몇 단"
          aria-invalid={invalidGauge || undefined}
          aria-describedby={
            invalidGauge || gaugeText === "" ? `${gaugeId}-help` : undefined
          }
          value={gaugeText}
          onChange={event => {
            const value = event.currentTarget.value;
            setGaugeDraft(value);
            if (value === "") onGaugeChange(undefined);
            else if (isRowGauge(Number(value))) onGaugeChange(Number(value));
          }}
          onBlur={() => {
            if (!invalidGauge) setGaugeDraft(null);
          }}
          className={s.countInput}
        />
        <span>단</span>
        {invalidGauge || gaugeText === "" ? (
          <p className={s.gaugeDetail} id={`${gaugeId}-help`}>
            {invalidGauge
              ? "0보다 큰 단 수를 입력하세요."
              : "세로 10cm의 단 수를 입력하면 길이가 보여요."}
          </p>
        ) : (
          <div className={s.gaugeDetail}>
            <ScarfLength estimate={estimatedLength} />
          </div>
        )}
      </div>
    </FieldGroup>
  );
}
