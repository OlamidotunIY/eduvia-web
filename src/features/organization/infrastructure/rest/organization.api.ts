import { apiClient } from '@/shared/api';
import type {
  ApproveApplicationDto,
  ChangeMemberRoleDto,
  CreateOrganizationDto,
  CreateOrganizationRoleDto,
  OrgAnalyticsResponseDto,
  OrganizationMemberDto,
  OrganizationPermissionResponseDto,
  OrganizationPublicProfileDto,
  OrganizationRoleResponseDto,
  RejectApplicationDto,
  RequestShowcaseUploadUrlDto,
  SendInvitationDto,
  ShowcaseUploadUrlResponseDto,
  SupportedCountryDto,
  TeacherApplicationDto,
  TeacherApplicationSettingsDto,
  UpdateOrganizationDto,
  UpdateOrganizationRoleDto,
  UpdateTeacherApplicationSettingsDto,
} from '@/shared/api/generated';

export const organizationApi = {
  createOrganization: (payload: CreateOrganizationDto) =>
    apiClient
      .post<{ organizationId: string }>('/organizations', payload)
      .then((r) => r.data),

  switchOrganization: (organizationId: string) =>
    apiClient
      .post<void>(`/organizations/active/${organizationId}`)
      .then(() => undefined),

  getPublicProfileBySlug: (slug: string) =>
    apiClient
      .get<OrganizationPublicProfileDto>(
        `/organizations/${encodeURIComponent(slug)}`,
      )
      .then((r) => r.data),

  updateProfile: (organizationId: string, payload: UpdateOrganizationDto) =>
    apiClient
      .patch<void>(`/organizations/${organizationId}`, payload)
      .then(() => undefined),

  listSupportedCountries: () =>
    apiClient
      .get<SupportedCountryDto[]>('/marketplace/countries')
      .then((r) => r.data),

  requestShowcaseImageUploadUrl: (
    organizationId: string,
    payload: RequestShowcaseUploadUrlDto,
  ) =>
    apiClient
      .post<ShowcaseUploadUrlResponseDto>(
        `/organizations/${organizationId}/showcase-image/upload-url`,
        payload,
      )
      .then((r) => r.data),

  getApplicationSettings: (organizationId: string) =>
    apiClient
      .get<TeacherApplicationSettingsDto>(
        `/organizations/${organizationId}/applications/settings`,
      )
      .then((r) => r.data),

  updateApplicationSettings: (
    organizationId: string,
    payload: UpdateTeacherApplicationSettingsDto,
  ) =>
    apiClient
      .patch<TeacherApplicationSettingsDto>(
        `/organizations/${organizationId}/applications/settings`,
        payload,
      )
      .then((r) => r.data),

  listApplications: (organizationId: string, status?: string) =>
    apiClient
      .get<TeacherApplicationDto[]>(
        `/organizations/${organizationId}/applications`,
        { params: status ? { status } : undefined },
      )
      .then((r) => r.data),

  approveApplication: (
    organizationId: string,
    applicationId: string,
    payload?: ApproveApplicationDto,
  ) =>
    apiClient
      .post<void>(
        `/organizations/${organizationId}/applications/${applicationId}/approve`,
        payload ?? {},
      )
      .then(() => undefined),

  rejectApplication: (
    organizationId: string,
    applicationId: string,
    payload?: RejectApplicationDto,
  ) =>
    apiClient
      .post<void>(
        `/organizations/${organizationId}/applications/${applicationId}/reject`,
        payload ?? {},
      )
      .then(() => undefined),

  listMembers: (organizationId: string) =>
    apiClient
      .get<OrganizationMemberDto[]>(
        `/organizations/${organizationId}/members`,
      )
      .then((r) => r.data),

  inviteMember: (organizationId: string, payload: SendInvitationDto) =>
    apiClient
      .post<unknown>(`/organizations/${organizationId}/invitations`, payload)
      .then((r) => r.data),

  getInvitationPreview: (token: string) =>
    apiClient
      .get<{
        id: string;
        status: string;
        expiresAt: string;
        inviteeEmail: string;
        inviteeEmailMasked: string;
        role: string;
        subjects: string[];
        accountExists: boolean;
        organization: {
          id: string;
          name: string;
          slug: string | null;
          logoUrl: string | null;
        };
        inviterName: string | null;
      }>(`/organizations/invitations/${encodeURIComponent(token)}`)
      .then((r) => r.data),

  acceptInvitation: (token: string) =>
    apiClient
      .post<{ id: string; orgId: string }>(
        `/organizations/invitations/${encodeURIComponent(token)}/accept`,
      )
      .then((r) => r.data),

  declineInvitation: (token: string) =>
    apiClient
      .post<{ id: string; status: string; orgId: string }>(
        `/organizations/invitations/${encodeURIComponent(token)}/decline`,
      )
      .then((r) => r.data),

  resendInvitation: (organizationId: string, invitationId: string) =>
    apiClient
      .post<{ id: string; rawToken: string; expiresAt: string }>(
        `/organizations/${organizationId}/invitations/${invitationId}/resend`,
      )
      .then((r) => r.data),

  revokeInvitation: (organizationId: string, invitationId: string) =>
    apiClient
      .post<{ id: string; status: string }>(
        `/organizations/${organizationId}/invitations/${invitationId}/revoke`,
      )
      .then((r) => r.data),

  changeMemberRole: (
    organizationId: string,
    userId: string,
    payload: ChangeMemberRoleDto,
  ) =>
    apiClient
      .patch<unknown>(
        `/organizations/${organizationId}/members/${userId}/role`,
        payload,
      )
      .then((r) => r.data),

  suspendMember: (organizationId: string, userId: string) =>
    apiClient
      .delete<unknown>(`/organizations/${organizationId}/members/${userId}`)
      .then((r) => r.data),

  listPermissions: (organizationId: string) =>
    apiClient
      .get<OrganizationPermissionResponseDto[]>(
        `/organizations/${organizationId}/permissions`,
      )
      .then((r) => r.data),

  listRoles: (organizationId: string) =>
    apiClient
      .get<OrganizationRoleResponseDto[]>(
        `/organizations/${organizationId}/roles`,
      )
      .then((r) => r.data),

  createRole: (organizationId: string, payload: CreateOrganizationRoleDto) =>
    apiClient
      .post<void>(`/organizations/${organizationId}/roles`, payload)
      .then(() => undefined),

  updateRole: (
    organizationId: string,
    roleId: string,
    payload: UpdateOrganizationRoleDto,
  ) =>
    apiClient
      .patch<void>(`/organizations/${organizationId}/roles/${roleId}`, payload)
      .then(() => undefined),

  getAnalytics: (organizationId: string, snapshotDate?: string) =>
    apiClient
      .get<OrgAnalyticsResponseDto>(`/orgs/${organizationId}/analytics`, {
        params: snapshotDate ? { snapshotDate } : undefined,
      })
      .then((r) => r.data),
};
