import { useEffect, useRef, useState } from "react";
import { Button, Section, SectionHeader } from "@fleetia/lagrange";

import { saveScarf, type ScarfDetails } from "./scarfImage";
import type { ScarfColors } from "../../types/game.types";
import { buildLegend } from "../../utils/legendUtils";
import { Legend } from "../legend/Legend";
import * as s from "./ScarfHorizontal.css";

const REGULAR_SEASON_GAMES = 144;
const FONT_SAMPLE = "한화 이글스 정규 시즌 0123456789";
const FONT_TIMEOUT_MS = 8000;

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
  const [fontStatus, setFontStatus] = useState<"loading" | "ready" | "failed">(
    "loading"
  );
  const legend = buildLegend(colors, awaySame, showCancelLegend);
  const hasRegular = series.includes("REGULAR_SEASON");
  const emptyCount = hasRegular
    ? Math.max(0, REGULAR_SEASON_GAMES - rows.length)
    : 0;

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setFontStatus("failed");
    }, FONT_TIMEOUT_MS);
    void (async () => {
      try {
        const faces = await Promise.all(
          [500, 700].map(weight =>
            document.fonts.load(
              `${weight} 54px "KboDiamondGothic"`,
              FONT_SAMPLE
            )
          )
        );
        if (faces.some(face => !face.length))
          throw new Error("KBO font unavailable");
        if (active) setFontStatus("ready");
      } catch {
        if (active) setFontStatus("failed");
      } finally {
        window.clearTimeout(timer);
      }
    })();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  async function handleSave() {
    const preview = previewRef.current;
    if (!preview || fontStatus !== "ready" || saving) return;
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
            disabled={saving || fontStatus === "loading"}
            onClick={
              fontStatus === "failed"
                ? () => window.location.reload()
                : handleSave
            }
          >
            {fontStatus === "failed" ? "글꼴 다시 불러오기" : "이미지로 저장"}
          </Button>
        }
      />
      {fontStatus === "loading" && (
        <p role="status">이미지 저장용 글꼴을 불러오는 중이에요.</p>
      )}
      {fontStatus === "failed" && (
        <p role="alert">
          글꼴을 아직 준비하지 못했어요. 인터넷 연결을 확인하고 페이지를
          새로고침해 주세요.
        </p>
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
