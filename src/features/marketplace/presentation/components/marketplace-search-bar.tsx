import { Search } from "lucide-react";

interface MarketplaceSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  placeholder?: string;
  size?: "md" | "lg";
  className?: string;
}

export function MarketplaceSearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = "What subject or academy are you looking for?",
  size = "md",
  className = "",
}: MarketplaceSearchBarProps) {
  const heightClass = size === "lg" ? "h-12" : "h-10";
  const buttonWidth = size === "lg" ? "w-14" : "w-11";

  return (
    <form
      onSubmit={onSubmit}
      className={`flex ${heightClass} w-full overflow-hidden rounded-md border border-border bg-background focus-within:border-ring transition-colors ${className}`}
    >
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent px-4 text-sm text-foreground placeholder:text-muted-foreground outline-none"
      />
      <button
        type="submit"
        aria-label="Search marketplace"
        className={`flex ${buttonWidth} shrink-0 items-center justify-center bg-foreground text-background hover:bg-foreground/90 transition-colors cursor-pointer`}
      >
        <Search className="size-4" />
      </button>
    </form>
  );
}
