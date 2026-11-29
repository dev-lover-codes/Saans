"use client";

import { HOUSEHOLDS } from "@/lib/model/household";
import { HouseholdSchema, type HouseholdType } from "@/lib/schemas/domain";

interface HouseholdSelectProps {
  readonly household: HouseholdType;
  readonly onHouseholdChange: (val: HouseholdType) => void;
}

/** Accessible household schedule selector field used inside {@link CityForm}. */
export function HouseholdSelect({
  household,
  onHouseholdChange,
}: HouseholdSelectProps) {
  return (
    <div className="hhfield">
      <label htmlFor="household">Household</label>
      <select
        id="household"
        name="household"
        value={household}
        onChange={(e) => {
          const parsed = HouseholdSchema.safeParse(e.target.value);
          if (parsed.success) {
            onHouseholdChange(parsed.data);
          }
        }}
      >
        {Object.values(HOUSEHOLDS).map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}
