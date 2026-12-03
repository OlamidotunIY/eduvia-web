import { apiClient } from '@/shared/api';
import type {
  MarketplaceOrganizationDetailDto,
  MarketplaceOrganizationDto,
  MarketplaceSubjectDto,
  MarketplaceTeacherProfileDto,
  MyTeacherApplicationDto,
  ReceiveTeacherApplicationDto,
} from '@/shared/api/generated';

export const marketplaceApi = {
  listPublicOrganizations: () =>
    apiClient
      .get<MarketplaceOrganizationDto[]>('/marketplace/organizations')
      .then((r) => r.data),

  getPublicOrganization: (slugOrId: string) =>
    apiClient
      .get<MarketplaceOrganizationDetailDto>(
        `/marketplace/organizations/${encodeURIComponent(slugOrId)}`,
      )
      .then((r) => r.data),

  listPublicOrganizationSubjects: (organizationId: string) =>
    apiClient
      .get<MarketplaceSubjectDto[]>(
        `/marketplace/organizations/${organizationId}/subjects`,
      )
      .then((r) => r.data),

  getPublicTeacherProfile: (userId: string) =>
    apiClient
      .get<MarketplaceTeacherProfileDto>(
        `/marketplace/teachers/${encodeURIComponent(userId)}`,
      )
      .then((r) => r.data),

  listMyApplications: () =>
    apiClient
      .get<MyTeacherApplicationDto[]>('/marketplace/my-applications')
      .then((r) => r.data),

  applyToOrganization: (
    organizationId: string,
    payload: ReceiveTeacherApplicationDto,
  ) =>
    apiClient
      .post<void>(`/organizations/${organizationId}/applications`, payload)
      .then(() => undefined),
};
