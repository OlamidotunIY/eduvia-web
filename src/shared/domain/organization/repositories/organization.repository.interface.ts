import type {
  ApproveApplicationDto,
  ChangeMemberRoleDto,
  CreateOrganizationDto,
  CreateOrganizationRoleDto,
  RejectApplicationDto,
  SendInvitationDto,
  UpdateOrganizationDto,
  UpdateOrganizationRoleDto,
  UpdateTeacherApplicationSettingsDto,
} from '@/shared/api/generated';
import type { OrgAnalyticsData } from '../entities/org-analytics.entity';
import type { OrganizationMemberRecord } from '../entities/organization-member.entity';
import type { OrganizationPermissionItem } from '../entities/organization-permission.entity';
import type { OrganizationPublicProfile } from '../entities/organization-public-profile.entity';
import type { OrganizationRoleDefinition } from '../entities/organization-role.entity';
import type {
  TeacherApplicationRecord,
  TeacherApplicationSettings,
} from '../entities/teacher-application.entity';

export interface IOrganizationRepository {
  createOrganization(
    payload: CreateOrganizationDto,
  ): Promise<{ organizationId: string }>;
  switchOrganization(organizationId: string): Promise<void>;
  getPublicProfileBySlug(slug: string): Promise<OrganizationPublicProfile>;
  updateOrganizationProfile(
    organizationId: string,
    payload: UpdateOrganizationDto,
  ): Promise<void>;
  getTeacherApplicationSettings(
    organizationId: string,
  ): Promise<TeacherApplicationSettings>;
  updateTeacherApplicationSettings(
    organizationId: string,
    payload: UpdateTeacherApplicationSettingsDto,
  ): Promise<TeacherApplicationSettings>;
  listApplications(
    organizationId: string,
    status?: string,
  ): Promise<TeacherApplicationRecord[]>;
  approveApplication(
    organizationId: string,
    applicationId: string,
    payload?: ApproveApplicationDto,
  ): Promise<void>;
  rejectApplication(
    organizationId: string,
    applicationId: string,
    payload?: RejectApplicationDto,
  ): Promise<void>;
  listMembers(organizationId: string): Promise<OrganizationMemberRecord[]>;
  inviteMember(
    organizationId: string,
    payload: SendInvitationDto,
  ): Promise<unknown>;
  resendInvitation(
    organizationId: string,
    invitationId: string,
  ): Promise<{ id: string; rawToken: string; expiresAt: string }>;
  revokeInvitation(
    organizationId: string,
    invitationId: string,
  ): Promise<{ id: string; status: string }>;
  changeMemberRole(
    organizationId: string,
    memberId: string,
    payload: ChangeMemberRoleDto,
  ): Promise<unknown>;
  suspendMember(organizationId: string, memberId: string): Promise<unknown>;
  listPermissions(
    organizationId: string,
  ): Promise<OrganizationPermissionItem[]>;
  listRoles(organizationId: string): Promise<OrganizationRoleDefinition[]>;
  createRole(
    organizationId: string,
    payload: CreateOrganizationRoleDto,
  ): Promise<void>;
  updateRole(
    organizationId: string,
    roleId: string,
    payload: UpdateOrganizationRoleDto,
  ): Promise<void>;
  getAnalytics(
    organizationId: string,
    snapshotDate?: string,
  ): Promise<OrgAnalyticsData>;
}
