import type {
  CurriculumProfileSummary,
  CurriculumSearchResult,
  CurriculumTreeResponse,
  OrganizationCurriculumOverview,
} from "../entities/curriculum.entity";

export interface ICurriculumRepository {
  getOverview(organizationId: string): Promise<OrganizationCurriculumOverview>;
  listPlatformCurricula(
    countryCode?: string,
    isActive?: boolean,
  ): Promise<CurriculumProfileSummary[]>;
  getPlatformCurriculum(curriculumId: string): Promise<CurriculumProfileSummary>;
  getTree(
    organizationId: string,
    curriculumId: string,
  ): Promise<CurriculumTreeResponse>;
  getPlatformTree(curriculumId: string): Promise<CurriculumTreeResponse>;
  search(
    organizationId: string,
    query: string,
    curriculumId?: string,
  ): Promise<CurriculumSearchResult[]>;
  searchPlatform(
    query: string,
    curriculumId?: string,
  ): Promise<CurriculumSearchResult[]>;
}
