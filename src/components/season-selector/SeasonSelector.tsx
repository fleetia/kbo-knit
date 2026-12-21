import { useEffect, useState } from "react";
import { FieldGroup, Select } from "@fleetia/lagrange";

import { CURRENT_YEAR } from "../../constants/defaults";
import * as s from "./SeasonSelector.css";

type Props = {
  value: number;
  onChange: (season: number) => void;
};

const START_YEAR = 2025;
// Bundled files cover offline/manual builds; the runtime index also picks up data-only publishes.
const bundledYears = Object.keys(
  import.meta.glob("../../../data/[0-9][0-9][0-9][0-9].json")
)
  .map(path => Number(path.slice(-9, -5)))
  .filter(year => year >= START_YEAR && year <= CURRENT_YEAR + 1);
const YEARS = [
  ...new Set([
    ...Array.from(
      { length: CURRENT_YEAR - START_YEAR + 1 },
      (_, i) => CURRENT_YEAR - i
    ),
    ...bundledYears
  ])
].sort((a, b) => b - a);

export function SeasonSelector({ value, onChange }: Props) {
  const [years, setYears] = useState(YEARS);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/data/seasons.json", {
      signal: controller.signal,
      cache: "no-cache"
    })
      .then(async r => {
        if (!r.ok) return;
        const data: unknown = await r.json();
        if (Array.isArray(data))
          setYears(
            [
              ...new Set([
                ...YEARS,
                ...data.filter(
                  (year): year is number =>
                    Number.isInteger(year) &&
                    year >= START_YEAR &&
                    year <= CURRENT_YEAR + 1
                )
              ])
            ].sort((a, b) => b - a)
          );
      })
      .catch(() => {
        /* Older/offline deployments retain the existing season list. */
      });
    return () => controller.abort();
  }, []);
  return (
    <FieldGroup legend="시즌" className={s.group}>
      <Select
        value={String(value)}
        onChange={event => onChange(Number(event.currentTarget.value))}
        aria-label="시즌"
      >
        {years.map(year => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </Select>
    </FieldGroup>
  );
}
