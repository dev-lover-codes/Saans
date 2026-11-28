"use client";

import { HOUSEHOLDS } from "@/lib/model/household";
import type { HouseholdType } from "@/lib/schemas/domain";

const MAX_CITY_LENGTH = 60;

interface CityFormProps {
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
      id="cityForm"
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
          maxLength={MAX_CITY_LENGTH}
          required
          value={cityInput}
          onChange={(e) => onCityChange(e.target.value)}
        />
      </div>

      <div className="hhfield">
        <label htmlFor="household">Household</label>
        <select
          id="household"
          name="household"
          value={household}
          onChange={(e) => onHouseholdChange(e.target.value as HouseholdType)}
        >
          {Object.values(HOUSEHOLDS).map((h) => (
            <option key={h.id} value={h.id}>
              {h.label}
            </option>
          ))}
        </select>
      </div>

      <button className="btn" id="goBtn" type="submit" disabled={loading}>
        {loading ? "Checking…" : "Build my budget"}
      </button>
    </form>
  );
}
