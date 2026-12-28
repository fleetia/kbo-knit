import { FieldGroup, Select } from "@fleetia/lagrange";

import { useAvailableSeasons } from "../../hooks/useAvailableSeasons";
import * as s from "./SeasonSelector.css";

type Props = {
  value: number;
  onChange: (season: number) => void;
};

export function SeasonSelector({ value, onChange }: Props) {
  const { years } = useAvailableSeasons();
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
