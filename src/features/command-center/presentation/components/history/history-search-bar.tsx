import { useForm } from "@tanstack/react-form";
import { Search, X } from "lucide-react";

interface HistorySearchBarProps {
  initialQuery?: string;
  onQueryChange: (query: string) => void;
}

export function HistorySearchBar({
  initialQuery = "",
  onQueryChange,
}: HistorySearchBarProps) {
  const form = useForm({
    defaultValues: { query: initialQuery },
  });

  return (
    <div className="px-3 pb-2.5 shrink-0">
      <form
        onSubmit={(e) => e.preventDefault()}
        className="relative flex items-center"
      >
        <Search className="absolute left-2.5 size-3.5 text-muted-foreground pointer-events-none" />
        <form.Field name="query">
          {(field) => (
            <>
              <input
                type="text"
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => {
                  field.handleChange(e.target.value);
                  onQueryChange(e.target.value);
                }}
                placeholder="Search chats..."
                className="w-full rounded-lg border border-border/60 bg-muted/20 pl-8 pr-7 py-1.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary/50"
                autoFocus
              />
              {field.state.value && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    field.handleChange("");
                    onQueryChange("");
                  }}
                  className="absolute right-2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              )}
            </>
          )}
        </form.Field>
      </form>
    </div>
  );
}
