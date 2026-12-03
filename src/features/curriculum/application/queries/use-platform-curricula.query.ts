import { useQuery } from "@tanstack/react-query";
import { curriculumRepository } from "../../infrastructure";

export function usePlatformCurriculaQuery(
  enabled = true,
  countryCode?: string,
  isActive?: boolean,
) {
  return useQuery({
    queryKey: ["curriculum", "platform", { countryCode, isActive }],
    queryFn: () =>
      curriculumRepository.listPlatformCurricula(countryCode, isActive),
    enabled,
  });
}
