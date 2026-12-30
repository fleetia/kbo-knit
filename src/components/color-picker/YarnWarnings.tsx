import { useState } from "react";
import { Button } from "@fleetia/lagrange";
import type { AppState } from "../../types/game.types";
import { LABELS, yarnFeedback } from "../../utils/yarnColors";
import * as s from "./ColorPicker.css";
type Colors = AppState["colors"];
export function YarnWarnings({
  colors,
  awaySame,
  cancelRows,
  onChange
}: {
  colors: Colors;
  awaySame: boolean;
  cancelRows: number;
  onChange: (k: keyof Colors, hex: string) => void;
}) {
  const [opened, setOpened] = useState<string | null>(null);
  const { pairs, suggest } = yarnFeedback(colors, awaySame, cancelRows);
  if (!pairs.length) return null;
  const label = (key: keyof Colors) =>
    awaySame ? LABELS[key].split(" ")[1] : LABELS[key];
  return (
    <aside aria-label="비슷한 실 색" className={s.warnings}>
      <h4>비슷한 실 색</h4>
      {pairs.map(({ left, right }) => {
        const id = left + right;
        return (
          <div key={id} className={s.notice}>
            <span>
              {label(left)}·{label(right)} 색이 비슷해요.
            </span>
            <Button
              type="button"
              variant="secondary"
              aria-expanded={opened === id}
              onClick={() => setOpened(opened === id ? null : id)}
            >
              {label(right)} 색 바꾸기
            </Button>
            {opened === id && (
              <div className={s.choices}>
                {suggest(right).map(hex => (
                  <Button
                    key={hex}
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      onChange(right, hex);
                      setOpened(null);
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className={s.swatch}
                      style={{ backgroundColor: hex }}
                    />
                    {hex}
                  </Button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </aside>
  );
}
