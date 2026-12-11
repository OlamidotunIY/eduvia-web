import { ArrowRight, Layers } from "lucide-react";
import type { CurriculumProfileSummary } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { CountryFlag, getCountryName } from "@/shared/ui/country-flag";

interface CurriculumCardProps {
  curriculum: CurriculumProfileSummary;
  onView: (curriculum: CurriculumProfileSummary) => void;
}

/** Borderless card view for a curriculum framework matching table columns and navigation. */
export function CurriculumCard({ curriculum, onView }: CurriculumCardProps) {
  const countryName = getCountryName(curriculum.countryCode);

  return (
    <Card
      size="sm"
      variant="borderless"
      role="button"
      tabIndex={0}
      onClick={() => onView(curriculum)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onView(curriculum);
        }
      }}
      className="h-full justify-between gap-4 transition-colors hover:bg-muted/75 dark:hover:bg-card/65 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      <CardHeader className="gap-1.5">
        <div className="min-w-0">
          <CardTitle className="truncate text-sm font-semibold text-foreground">
            {curriculum.name}
          </CardTitle>
          <CardDescription className="mt-0.5 text-[11px]">
            {curriculum.shortCode}
          </CardDescription>
        </div>
        <CardAction>
          <Badge
            variant="outline"
            className={
              curriculum.isActive
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-zinc-500/30 bg-zinc-500/10 text-zinc-500 dark:text-zinc-400"
            }
          >
            {curriculum.isActive ? "Active" : "Inactive"}
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="gap-2.5 text-xs">
        <div className="flex items-center gap-2 text-foreground">
          <CountryFlag code={curriculum.countryCode} name={countryName} />
          <span className="truncate font-medium">{countryName}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
          <span className="truncate">
            {curriculum.authority || "Standard authority"}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Layers className="size-3.5 text-muted-foreground/80" />
            <span>{curriculum.version || "Current"}</span>
          </span>
        </div>
      </CardContent>

      <CardFooter className="justify-between border-t border-border/50 pt-3">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
          <span>View standards</span>
          <ArrowRight className="size-3 transition-transform group-hover/card:translate-x-0.5" />
        </span>
      </CardFooter>
    </Card>
  );
}
