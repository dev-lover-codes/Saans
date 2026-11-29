"use client";

import { HouseholdSelect } from "@/components/hero/HouseholdSelect";
import { CITY_NAME_MAX } from "@/lib/model/limits";
import type { HouseholdType } from "@/lib/schemas/domain";

/** Controlled props for {@link CityForm}. */
export interface CityFormProps {
  readonly cityInput: string;
  readonly onCityChange: (val: string) => void;
  readonly household: HouseholdType;
  readonly onHouseholdChange: (val: HouseholdType) => void;
  readonly onSearch: (city: string) => void;
  readonly loading: boolean;
}

/** City search input paired with household routine selector. */
export function CityForm({
  cityInput,
  onCityChange,
  household,
  onHouseholdChange,
  onSearch,
  loading,
}: CityFormProps) {
  return (
    <form
      className="cityform"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(cityInput);
      }}
    >
      <div className="cityfield">
        <label htmlFor="city">City name</label>
        <input
          id="city"
          name="city"
          type="text"
          placeholder="Type your city, e.g. Delhi"
          maxLength={CITY_NAME_MAX}
          required
          value={cityInput}
          onChange={(e) => onCityChange(e.target.value)}
        />
      </div>
      <HouseholdSelect
        household={household}
        onHouseholdChange={onHouseholdChange}
      />
      <button className="button" type="submit" disabled={loading}>
        {loading ? "Checking…" : "Build my budget"}
      </button>
    </form>
  );
}
