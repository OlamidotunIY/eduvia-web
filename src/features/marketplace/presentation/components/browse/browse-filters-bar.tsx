import { useForm } from "@tanstack/react-form";
import { useEffect } from "react";
import { X } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";

export type MarketplaceSortKey =
  | "recommended"
  | "students_desc"
  | "teachers_desc"
  | "price_asc"
  | "name_asc";

export type MarketplaceBillingIntervalFilter =
  | "all"
  | "monthly"
  | "quarterly"
  | "annually";

export interface MarketplaceBrowseFilters {
  maxMonthlyBudget: string;
  billingInterval: MarketplaceBillingIntervalFilter;
  selectedCountry: string;
  tuitionOnly: boolean;
  hiringOnly: boolean;
  sortBy: MarketplaceSortKey;
}

const SORT_LABELS: Record<MarketplaceSortKey, string> = {
  recommended: "Best match",
  students_desc: "Most students",
  teachers_desc: "Most tutors",
  price_asc: "Price: Low to high",
  name_asc: "Name (A–Z)",
};

const BILLING_INTERVAL_LABELS: Record<MarketplaceBillingIntervalFilter, string> = {
  all: "Billing Cycle",
  monthly: "Monthly",
  quarterly: "Quarterly (Term)",
  annually: "Annually",
};

interface BrowseFiltersBarProps {
  filters: MarketplaceBrowseFilters;
  availableCountries: string[];
  resultsCount: number;
  searchQuery: string;
  hasFilters: boolean;
  onFiltersChange: (next: MarketplaceBrowseFilters) => void;
  onClearSearchQuery: () => void;
  onClearAllFilters: () => void;
}

export function BrowseFiltersBar({
  filters,
  availableCountries,
  resultsCount,
  searchQuery,
  hasFilters,
  onFiltersChange,
  onClearSearchQuery,
  onClearAllFilters,
}: BrowseFiltersBarProps) {
  const form = useForm({
    defaultValues: filters,
  });

  useEffect(() => {
    form.setFieldValue("maxMonthlyBudget", filters.maxMonthlyBudget);
    form.setFieldValue("billingInterval", filters.billingInterval);
    form.setFieldValue("selectedCountry", filters.selectedCountry);
    form.setFieldValue("tuitionOnly", filters.tuitionOnly);
    form.setFieldValue("hiringOnly", filters.hiringOnly);
    form.setFieldValue("sortBy", filters.sortBy);
  }, [filters, form]);

  const emitFilterChange = <K extends keyof MarketplaceBrowseFilters>(
    key: K,
    value: MarketplaceBrowseFilters[K],
  ) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  return (
    <>
      {/* Filter Bar */}
      <form
        onSubmit={(e) => e.preventDefault()}
        className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <form.Field name="maxMonthlyBudget">
            {(field) => (
              <Select
                value={field.state.value}
                onValueChange={(value) => {
                  const next = value ?? "all";
                  field.handleChange(next);
                  emitFilterChange("maxMonthlyBudget", next);
                }}
              >
                <SelectTrigger className="h-9 min-w-[130px] rounded-md border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-ring">
                  <SelectValue>
                    {field.state.value === "all"
                      ? "Budget"
                      : `Up to ${Number(field.state.value).toLocaleString()}`}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any Tuition</SelectItem>
                  <SelectItem value="25000">Up to 25,000</SelectItem>
                  <SelectItem value="50000">Up to 50,000</SelectItem>
                  <SelectItem value="100000">Up to 100,000</SelectItem>
                </SelectContent>
              </Select>
            )}
          </form.Field>

          <form.Field name="billingInterval">
            {(field) => (
              <Select
                value={field.state.value}
                onValueChange={(value) => {
                  const next =
                    (value as MarketplaceBillingIntervalFilter) ?? "all";
                  field.handleChange(next);
                  emitFilterChange("billingInterval", next);
                }}
              >
                <SelectTrigger className="h-9 min-w-[140px] rounded-md border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-ring">
                  <SelectValue>
                    {BILLING_INTERVAL_LABELS[field.state.value]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any Billing Cycle</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly (Term)</SelectItem>
                  <SelectItem value="annually">Annually</SelectItem>
                </SelectContent>
              </Select>
            )}
          </form.Field>

          <form.Field name="selectedCountry">
            {(field) => (
              <Select
                value={field.state.value}
                onValueChange={(value) => {
                  const next = value ?? "all";
                  field.handleChange(next);
                  emitFilterChange("selectedCountry", next);
                }}
              >
                <SelectTrigger className="h-9 min-w-[125px] rounded-md border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-ring">
                  <SelectValue>
                    {field.state.value === "all"
                      ? "Country"
                      : field.state.value}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Countries</SelectItem>
                  {availableCountries.map((country) => (
                    <SelectItem key={country} value={country}>
                      {country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </form.Field>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <form.Field name="tuitionOnly">
            {(field) => (
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground/90 cursor-pointer">
                <Switch
                  checked={field.state.value}
                  onCheckedChange={(checked) => {
                    field.handleChange(checked);
                    emitFilterChange("tuitionOnly", checked);
                  }}
                  aria-label="Tuition plans available"
                />
                <span>Tuition plans</span>
              </label>
            )}
          </form.Field>

          <form.Field name="hiringOnly">
            {(field) => (
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground/90 cursor-pointer">
                <Switch
                  checked={field.state.value}
                  onCheckedChange={(checked) => {
                    field.handleChange(checked);
                    emitFilterChange("hiringOnly", checked);
                  }}
                  aria-label="Hiring teachers"
                />
                <span>Hiring teachers</span>
              </label>
            )}
          </form.Field>
        </div>
      </form>

      {/* Active Query Chip + Results Count & Sort Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-foreground">
            {resultsCount.toLocaleString()}{" "}
            {resultsCount === 1 ? "result" : "results"}
          </span>
          {searchQuery.trim() && (
            <Badge
              variant="outline"
              className="gap-1 border-border bg-muted/40 text-xs text-foreground/90"
            >
              Search: &ldquo;{searchQuery.trim()}&rdquo;
              <button
                type="button"
                onClick={onClearSearchQuery}
                aria-label="Clear search term"
                className="cursor-pointer"
              >
                <X className="size-3" />
              </button>
            </Badge>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>

        <form.Field name="sortBy">
          {(field) => (
            <div className="flex items-center gap-1.5">
              <span>Sort by:</span>
              <Select
                value={field.state.value}
                onValueChange={(value) => {
                  if (value) {
                    const next = value as MarketplaceSortKey;
                    field.handleChange(next);
                    emitFilterChange("sortBy", next);
                  }
                }}
              >
                <SelectTrigger className="h-8 border-0 bg-transparent px-1.5 text-xs font-bold text-foreground shadow-none focus:ring-0">
                  <SelectValue>{SORT_LABELS[field.state.value]}</SelectValue>
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="recommended">Best match</SelectItem>
                  <SelectItem value="students_desc">Most students</SelectItem>
                  <SelectItem value="teachers_desc">Most tutors</SelectItem>
                  <SelectItem value="price_asc">Price: Low to high</SelectItem>
                  <SelectItem value="name_asc">Name (A–Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </form.Field>
      </div>
    </>
  );
}
