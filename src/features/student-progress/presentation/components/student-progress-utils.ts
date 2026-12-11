import type { MasteryTier } from "@/shared/domain";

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
