import { apiClient } from "@/shared/api";
import type {
  CurriculumProfileDetailDto,
  CurriculumSearchResultDto,
  CurriculumSummaryDto,
  CurriculumTreeNodeDto,
  PlatformSubjectObjectiveDto,
  PlatformSubjectSubtopicDto,
  PlatformSubjectTaxonomyDto,
  PlatformSubjectTopicDto,
} from "@/shared/api/generated";

export type PlatformSubjectObjectiveItem = PlatformSubjectObjectiveDto;
export type PlatformSubjectSubtopicItem = PlatformSubjectSubtopicDto;
export type PlatformSubjectTopicItem = PlatformSubjectTopicDto;
export type PlatformSubjectTaxonomyItem = PlatformSubjectTaxonomyDto;

export const curriculumApi = {
  getPlatformSubjectsTaxonomy: (category?: string) =>
    apiClient
      .get<PlatformSubjectTaxonomyDto[]>("/platform-subjects/taxonomy", {
        params: category ? { category } : undefined,
      })
      .then((response) => response.data),

  listPlatformCurricula: (countryCode?: string, isActive?: boolean) =>
    apiClient
      .get<CurriculumSummaryDto[]>("/curricula", {
        params: {
          ...(countryCode ? { countryCode } : {}),
          ...(typeof isActive === "boolean" ? { isActive: String(isActive) } : {}),
        },
      })
      .then((response) => response.data),

  getPlatformCurriculum: (curriculumId: string) =>
    apiClient
      .get<CurriculumProfileDetailDto>(`/curricula/${curriculumId}`)
      .then((response) => response.data),

  getPlatformTree: (curriculumId: string) =>
    apiClient
      .get<CurriculumTreeNodeDto[]>(`/curricula/${curriculumId}/tree`)
      .then((response) => response.data),

  searchPlatform: (query: string, curriculumId?: string) =>
    apiClient
      .get<CurriculumSearchResultDto[]>("/curriculum-nodes/search", {
        params: {
          q: query,
          ...(curriculumId ? { curriculumId } : {}),
        },
      })
      .then((response) => response.data),

  getOverview: (organizationId: string) =>
    apiClient
      .get<unknown>(`/organizations/${organizationId}/curriculum/overview`)
      .then((response) => response.data),

  getTree: (organizationId: string, curriculumId: string) =>
    apiClient
      .get<unknown>(
        `/organizations/${organizationId}/curriculum/${curriculumId}/tree`,
      )
      .then((response) => response.data),

  search: (organizationId: string, query: string, curriculumId?: string) =>
    apiClient
      .get<unknown>(`/organizations/${organizationId}/curriculum/search`, {
        params: {
          q: query,
          ...(curriculumId ? { curriculumId } : {}),
        },
      })
      .then((response) => response.data),
};
