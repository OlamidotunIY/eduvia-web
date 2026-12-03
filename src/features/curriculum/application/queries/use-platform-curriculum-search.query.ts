import { useQuery } from "@tanstack/react-query";
import { curriculumRepository } from "../../infrastructure";

export function usePlatformCurriculumSearchQuery(
  query: string,
  curriculumId?: string,
  enabled = true,
) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ["curriculum", "platform", "search", curriculumId ?? "all", trimmed],
    queryFn: () => curriculumRepository.searchPlatform(trimmed, curriculumId),
    enabled: Boolean(enabled && trimmed.length >= 2),
  });
}
