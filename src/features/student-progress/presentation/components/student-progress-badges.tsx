import type { MasteryTier } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";

export function MasteryTierBadge({ tier }: { tier: MasteryTier }) {
  switch (tier) {
    case "Mastered":
      return (
        <Badge
          variant="outline"
          className="border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0 text-[10px] text-emerald-500"
        >
          Mastered
        </Badge>
      );
    case "Proficient":
      return (
        <Badge
          variant="outline"
          className="border-sky-500/20 bg-sky-500/10 px-1.5 py-0 text-[10px] text-sky-500"
        >
          Proficient
        </Badge>
      );
    case "In Progress":
      return (
        <Badge
          variant="outline"
          className="border-blue-500/20 bg-blue-500/10 px-1.5 py-0 text-[10px] text-blue-500"
        >
          In Progress
        </Badge>
      );
    case "Needs Support":
    default:
      return (
        <Badge
          variant="outline"
          className="border-amber-500/20 bg-amber-500/10 px-1.5 py-0 text-[10px] text-amber-500"
        >
          Needs Support
        </Badge>
      );
  }
}

export function getMasteryBarColor(tier: MasteryTier): string {
  switch (tier) {
    case "Mastered":
      return "bg-emerald-500";
    case "Proficient":
      return "bg-sky-500";
    case "In Progress":
      return "bg-blue-500";
    case "Needs Support":
    default:
      return "bg-amber-500";
  }
}
