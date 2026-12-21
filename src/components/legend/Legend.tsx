import type { YarnLegendItem } from "../../utils/legendUtils";
import * as shared from "../../styles/shared.css";

type Props = {
  items: YarnLegendItem[];
};

export function Legend({ items }: Props) {
  return (
    <div className={shared.legend}>
      {items.map(item => (
        <div key={item.color} className={shared.legendItem}>
          <div className={shared.swatch} style={{ background: item.color }} />
          {item.label} · {item.total}단 (남은 {item.remaining}단)
        </div>
      ))}
    </div>
  );
}
