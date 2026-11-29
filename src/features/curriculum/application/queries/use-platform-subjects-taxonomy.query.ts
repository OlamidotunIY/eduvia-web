import { useQuery } from "@tanstack/react-query";
import { curriculumApi } from "../../infrastructure/rest/curriculum.api";

export const platformSubjectsTaxonomyQueryKey = (category?: string) =>
  ["platform-subjects", "taxonomy", category ?? "all"] as const;

export function usePlatformSubjectsTaxonomyQuery(category?: string) {
  return useQuery({
    queryKey: platformSubjectsTaxonomyQueryKey(category),
    queryFn: () => curriculumApi.getPlatformSubjectsTaxonomy(category),
    staleTime: 10 * 60 * 1000,
  });
}
