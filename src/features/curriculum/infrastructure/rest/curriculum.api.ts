import { apiClient } from "@/shared/api";

export interface PlatformSubjectObjectiveItem {
  id: string;
  code: string;
  statement: string;
  bloomLevel: string | null;
  displayOrder: number;
}

export interface PlatformSubjectSubtopicItem {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  levelBand: string | null;
  displayOrder: number;
  objectives: PlatformSubjectObjectiveItem[];
}

export interface PlatformSubjectTopicItem {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  subtopics: PlatformSubjectSubtopicItem[];
}

export interface PlatformSubjectTaxonomyItem {
  id: string;
  name: string;
  shortCode: string;
  slug: string | null;
  category: string;
  description: string | null;
  displayOrder: number;
  featured: boolean;
  topics: PlatformSubjectTopicItem[];
}

export const curriculumApi = {
  getPlatformSubjectsTaxonomy: (category?: string) =>
    apiClient
      .get<PlatformSubjectTaxonomyItem[]>("/platform-subjects/taxonomy", {
        params: category ? { category } : undefined,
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
