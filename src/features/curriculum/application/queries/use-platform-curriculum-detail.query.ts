import { useQuery } from "@tanstack/react-query";
import { curriculumRepository } from "../../infrastructure";

export function usePlatformCurriculumDetailQuery(
  curriculumId: string | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: ["curriculum", "platform", curriculumId, "detail"],
    queryFn: () => curriculumRepository.getPlatformCurriculum(curriculumId!),
    enabled: Boolean(enabled && curriculumId),
  });
}
