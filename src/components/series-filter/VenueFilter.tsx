import { Button, FieldGroup } from "@fleetia/lagrange";
import type { Venue } from "../../types/game.types";
import * as s from "./SeriesFilter.css";
const options = [
  ["all", "전체"],
  ["home", "홈만"],
  ["away", "원정만"]
] as const;
export function VenueFilter({
  value = "all",
  onChange
}: {
  value?: Venue;
  onChange: (v: Venue) => void;
}) {
  return (
    <FieldGroup legend="뜰 경기" className={s.group}>
      <div className={s.filters}>
        {options.map(([v, label]) => (
          <Button
            key={v}
            aria-pressed={value === v}
            className={s.btn}
            variant={value === v ? "primary" : "secondary"}
            onClick={() => onChange(v)}
          >
            {label}
          </Button>
        ))}
      </div>
    </FieldGroup>
  );
}
