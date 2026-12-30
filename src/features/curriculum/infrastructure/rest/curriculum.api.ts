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

  /** Lists distinct active jurisdiction codes from seeded CurriculumProfiles. */
  listJurisdictions: (countryCode?: string) =>
    apiClient
      .get<Array<{ countryCode: string; jurisdictionCode: string }>>(
        "/curricula/jurisdictions",
        { params: countryCode ? { countryCode } : undefined },
      )
      .then((response) => response.data),

  /** Lists active strand nodes grouped by grade (or flat tracks for ungraded curricula). */
  listCurriculumStrands: (curriculumId: string, gradeNumbers?: number[]) =>
    apiClient
      .get<{
        curriculumId: string;
        curriculumName: string;
        gradingModel: "graded" | "levelled" | "ungraded";
        groups: Array<{
          label: string;
          strands: Array<{
            id: string;
            name: string;
            code: string | null;
            gradeNumber: number | null;
            gradeLevel: string | null;
            courseCode: string | null;
            path: string;
          }>;
        }>;
      }>(`/curricula/${curriculumId}/strands`, {
        params:
          gradeNumbers && gradeNumbers.length > 0
            ? { gradeNumbers: gradeNumbers.join(",") }
            : undefined,
      })
      .then((response) => response.data),

  /** Auto-resolves the active curriculum profile for a `(country | jurisdiction, platformSubjectId)` pair. */
  resolveCurriculum: (params: {
    platformSubjectId: string;
    countryCode?: string;
    jurisdictionCode?: string;
  }) =>
    apiClient
      .get<{
        curriculumId: string;
        subjectNodeId: string;
        curriculum: {
          id: string;
          name: string;
          shortCode: string;
          countryCode: string;
          jurisdictionCode: string;
          gradingModel: "graded" | "levelled" | "ungraded";
          authority: string;
          version: string | null;
        };
      } | null>("/curricula/resolve", { params })
      .then((response) => response.data),

  /** Loads read-only platform-seeded Strand Lesson Guides for selected strand node IDs. */
  getStrandGuides: (nodeIds: string[]) =>
    nodeIds.length === 0
      ? Promise.resolve([])
      : apiClient
          .get<
            Array<{
              id: string;
              curriculumNodeId: string;
              title: string;
              summary: string | null;
              objectives: string[] | null;
              keyConcepts: Array<{ title: string; code?: string; summary?: string }> | null;
              teachingSteps: Array<{ step: number; title: string; durationMins?: number }> | null;
              isPlatformDefault: boolean;
              version: number;
            }>
          >("/curricula/strands/guides", {
            params: { nodeIds: nodeIds.join(",") },
          })
          .then((response) => response.data),
};
