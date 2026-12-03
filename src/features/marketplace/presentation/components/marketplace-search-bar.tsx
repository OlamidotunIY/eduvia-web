import { useForm } from "@tanstack/react-form";
import { Search, X } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";

interface MarketplaceSearchBarProps {
  initialValue?: string;
  onSearch: (query: string) => void;
  placeholder?: string;
  size?: "md" | "lg";
  className?: string;
}

export function MarketplaceSearchBar({
  initialValue = "",
  onSearch,
  placeholder = "Search academies, subjects, or curricula...",
  size = "md",
  className,
}: MarketplaceSearchBarProps) {
  const isLarge = size === "lg";

  const form = useForm({
    defaultValues: {
      query: initialValue,
    },
    onSubmit: async ({ value }) => {
      onSearch(value.query.trim());
    },
  });

  useEffect(() => {
    form.setFieldValue("query", initialValue);
  }, [form, initialValue]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
      role="search"
      className={cn(
        "flex w-full items-stretch overflow-hidden rounded-lg border border-border bg-background shadow-xs transition-shadow focus-within:border-emerald-700 dark:focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-700/15 dark:focus-within:ring-emerald-500/20",
        isLarge ? "h-12" : "h-10",
        className,
      )}
    >
      <form.Field name="query">
        {(field) => (
          <>
            <input
              type="search"
              name={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder={placeholder}
              aria-label={placeholder}
              className={cn(
                "min-w-0 flex-1 bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none",
                isLarge ? "px-4 text-sm sm:text-base" : "px-3.5 text-sm",
              )}
            />
            {field.state.value && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  field.handleChange("");
                  onSearch("");
                }}
                className="flex items-center px-2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            )}
          </>
        )}
      </form.Field>

      <Button
        type="submit"
        aria-label="Search marketplace"
        className={cn(
          "h-full rounded-none bg-[#222325] text-white hover:bg-emerald-800 shrink-0",
          isLarge ? "px-5" : "px-4",
        )}
      >
        <Search className={cn(isLarge ? "size-5" : "size-4")} />
      </Button>
    </form>
  );
}
