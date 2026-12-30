/**
 * Purpose:
 *   Live API-backed Country & Jurisdiction dropdown selectors for classroom creation,
 *   paired with the auto-resolved curriculum badge (`ResolvedCurriculumPreview`).
 *
 * Responsibilities:
 *   - Loads supported countries from `GET /marketplace/countries` (no hardcoded list).
 *   - Loads active jurisdictions for the chosen country from `GET /curricula/jurisdictions`.
 *   - Zero hardcoded fallback country (starts empty until the user selects).
 */

import { useEffect, useState } from "react";
import { apiClient } from "@/shared/api";
import { curriculumApi } from "@/features/curriculum/infrastructure/rest/curriculum.api";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/shared/ui/select";

interface SupportedCountryOption {
  code: string;
  name: string;
}

interface JurisdictionOption {
  countryCode: string;
  jurisdictionCode: string;
}

interface ClassroomRegionSelectorsProps {
  countryCode: string;
  jurisdictionCode: string;
  onCountryChange: (code: string) => void;
  onJurisdictionChange: (code: string) => void;
}

export function ClassroomRegionSelectors({
  countryCode,
  jurisdictionCode,
  onCountryChange,
  onJurisdictionChange,
}: ClassroomRegionSelectorsProps) {
  const [countries, setCountries] = useState<SupportedCountryOption[]>([]);
  const [jurisdictions, setJurisdictions] = useState<JurisdictionOption[]>([]);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .get<SupportedCountryOption[]>("/marketplace/countries")
      .then((res) => {
        if (!cancelled && Array.isArray(res.data)) {
          setCountries(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) setCountries([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!countryCode) {
      setJurisdictions([]);
      return;
    }
    let cancelled = false;
    curriculumApi
      .listJurisdictions(countryCode)
      .then((rows) => {
        if (!cancelled) setJurisdictions(rows);
      })
      .catch(() => {
        if (!cancelled) setJurisdictions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [countryCode]);

  const selectedCountry = countries.find((c) => c.code === countryCode);

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="grid gap-2">
        <Label>Country</Label>
        <Select
          value={countryCode || undefined}
          onValueChange={(value) => {
            onCountryChange(value ?? "");
            onJurisdictionChange("");
          }}
        >
          <SelectTrigger className="w-full">
            <span
              className={
                selectedCountry
                  ? "flex-1 truncate text-left"
                  : "flex-1 text-left text-muted-foreground"
              }
            >
              {selectedCountry
                ? `${selectedCountry.name} (${selectedCountry.code})`
                : "Select a country (optional)"}
            </span>
          </SelectTrigger>
          <SelectContent>
            {countries.map((c) => (
              <SelectItem key={c.code} value={c.code}>
                {c.name} ({c.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Used with Subject to auto-resolve the platform curriculum.
        </p>
      </div>

      <div className="grid gap-2">
        <Label>Jurisdiction / Region</Label>
        <Select
          disabled={!countryCode || jurisdictions.length === 0}
          value={jurisdictionCode || undefined}
          onValueChange={(value) => onJurisdictionChange(value ?? "")}
        >
          <SelectTrigger className="w-full">
            <span
              className={
                jurisdictionCode
                  ? "flex-1 truncate text-left"
                  : "flex-1 text-left text-muted-foreground"
              }
            >
              {jurisdictionCode ||
                (!countryCode
                  ? "Choose a country first"
                  : jurisdictions.length === 0
                    ? "No regions seeded yet"
                    : "Select a jurisdiction")}
            </span>
          </SelectTrigger>
          <SelectContent>
            {jurisdictions.map((j) => (
              <SelectItem
                key={j.jurisdictionCode}
                value={j.jurisdictionCode}
              >
                {j.jurisdictionCode}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Optional sub-region (e.g. CA-ON).
        </p>
      </div>
    </div>
  );
}
