import { useQuery } from "@tanstack/react-query";
import { curriculumRepository } from "../../infrastructure";

export function usePlatformCurriculumTreeQuery(
  curriculumId: string | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: ["curriculum", "platform", curriculumId, "tree"],
    queryFn: () => curriculumRepository.getPlatformTree(curriculumId!),
    enabled: Boolean(enabled && curriculumId),
  });
}
