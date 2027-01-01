import { useMemo, useState } from "react";
import { FieldGroup, Radio, RadioGroup, TextField } from "@fleetia/lagrange";

import type { RowMode, ScarfRow } from "../../types/game.types";
import { previewRowModes } from "../../utils/rowModePreview";
import * as s from "./RowModeSelector.css";

type Props = {
  rows: ScarfRow[];
  seasonInProgress: boolean;
  loadFailed?: boolean;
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

const MODE_DESCRIPTIONS: Record<RowMode, string> = {
  perGame: "경기마다 같은 줄 수로 떠요.",
  perScore: "우리 팀이 낸 점수만큼 떠요.",
  perOpScore: "이기면 득점, 지면 실점, 비기면 동점 점수만큼 떠요.",
  perDiff: "두 팀의 점수 차이만큼 떠요."
};
const numberFormat = new Intl.NumberFormat("ko-KR");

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
  rows,
  seasonInProgress,
  loadFailed = false,
  mode,
  count,
  cancelCount,
  onModeChange,
  onCountChange,
  onCancelCountChange
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [cancelDraft, setCancelDraft] = useState<string | null>(null);

  const previewCount = draft === null ? count : clampCount(draft);
  const previewCancelCount =
    cancelDraft === null ? cancelCount : clampCancelCount(cancelDraft);
  const previews = useMemo(
    () => previewRowModes(rows, previewCount, previewCancelCount),
    [rows, previewCount, previewCancelCount]
  );

  return (
    <FieldGroup legend="줄 수 설정" className={s.group}>
      <div className={s.row}>
        <span>경기 기준</span>
        <TextField
          type="number"
          aria-label="경기 기준 줄 수"
          min={1}
          max={10}
          value={draft ?? String(count)}
          onChange={event => setDraft(event.currentTarget.value)}
          onBlur={() => {
            const clamped = clampCount(draft ?? String(count));
            if (clamped !== count) onCountChange(clamped);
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
            if (clamped !== cancelCount) onCancelCountChange(clamped);
            setCancelDraft(null);
          }}
          className={s.countInput}
        />
        <span>줄 (0=숨김)</span>
      </div>
      <RadioGroup
        label="줄 수 계산 방식"
        value={mode}
        onValueChange={value => onModeChange(value as RowMode)}
        className={s.modes}
        description="점수에 줄 수를 곱해요. 0점이나 무승부로 계산값이 0이어도 최소 1단을 떠요."
      >
        {previews.map(({ mode: key, total }) => (
          <Radio key={key} value={key} description={MODE_DESCRIPTIONS[key]}>
            <span className={s.choiceTitle}>
              {MODE_LABELS[key]}
              <span className={s.total}>
                {loadFailed
                  ? "경기 데이터 확인 필요"
                  : total === null
                    ? "개막 후 보여요"
                    : (seasonInProgress ? "지금까지 " : "") +
                      numberFormat.format(total) +
                      "단"}
              </span>
            </span>
          </Radio>
        ))}
      </RadioGroup>
    </FieldGroup>
  );
}
