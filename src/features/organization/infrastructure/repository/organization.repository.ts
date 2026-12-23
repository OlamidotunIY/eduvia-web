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
  SendInvitationDto,
  TeacherApplicationDto,
  TeacherApplicationSettingsDto,
  UpdateOrganizationDto,
  UpdateOrganizationRoleDto,
  UpdateTeacherApplicationSettingsDto,
} from '@/shared/api/generated';
import {
  OrgAnalyticsData,
  OrganizationMemberRecord,
  OrganizationPermissionItem,
  OrganizationPublicProfile,
  OrganizationRoleDefinition,
  TeacherApplicationRecord,
  TeacherApplicationSettings,
  type IOrganizationRepository,
} from '@/shared/domain';
import { organizationApi } from '../rest/organization.api';

export class OrganizationRepository implements IOrganizationRepository {
  async createOrganization(
    payload: CreateOrganizationDto,
  ): Promise<{ organizationId: string }> {
    return organizationApi.createOrganization(payload);
  }

  async switchOrganization(organizationId: string): Promise<void> {
    await organizationApi.switchOrganization(organizationId);
  }

  async getPublicProfileBySlug(
    slug: string,
  ): Promise<OrganizationPublicProfile> {
    const dto = await organizationApi.getPublicProfileBySlug(slug);
    return this.mapPublicProfile(dto);
  }

  async updateOrganizationProfile(
    organizationId: string,
    payload: UpdateOrganizationDto,
  ): Promise<void> {
    await organizationApi.updateProfile(organizationId, payload);
  }

  async getTeacherApplicationSettings(
    organizationId: string,
  ): Promise<TeacherApplicationSettings> {
    const dto = await organizationApi.getApplicationSettings(organizationId);
    return this.mapApplicationSettings(dto);
  }

  async updateTeacherApplicationSettings(
    organizationId: string,
    payload: UpdateTeacherApplicationSettingsDto,
  ): Promise<TeacherApplicationSettings> {
    const dto = await organizationApi.updateApplicationSettings(
      organizationId,
      payload,
    );
    return this.mapApplicationSettings(dto);
  }

  async listApplications(
    organizationId: string,
    status?: string,
  ): Promise<TeacherApplicationRecord[]> {
    const dtos = await organizationApi.listApplications(organizationId, status);
    return (Array.isArray(dtos) ? dtos : []).map((dto) =>
      this.mapApplication(dto),
    );
  }

  async approveApplication(
    organizationId: string,
    applicationId: string,
    payload?: ApproveApplicationDto,
  ): Promise<void> {
    await organizationApi.approveApplication(
      organizationId,
      applicationId,
      payload,
    );
  }

  async rejectApplication(
    organizationId: string,
    applicationId: string,
    payload?: RejectApplicationDto,
  ): Promise<void> {
    await organizationApi.rejectApplication(
      organizationId,
      applicationId,
      payload,
    );
  }

  async listMembers(
    organizationId: string,
  ): Promise<OrganizationMemberRecord[]> {
    const dtos = await organizationApi.listMembers(organizationId);
    return (Array.isArray(dtos) ? dtos : []).map((dto) => this.mapMember(dto));
  }

  async inviteMember(
    organizationId: string,
    payload: SendInvitationDto,
  ): Promise<unknown> {
    return organizationApi.inviteMember(organizationId, payload);
  }

  async resendInvitation(
    organizationId: string,
    invitationId: string,
  ): Promise<{ id: string; rawToken: string; expiresAt: string }> {
    return organizationApi.resendInvitation(organizationId, invitationId);
  }

  async revokeInvitation(
    organizationId: string,
    invitationId: string,
  ): Promise<{ id: string; status: string }> {
    return organizationApi.revokeInvitation(organizationId, invitationId);
  }

  async changeMemberRole(
    organizationId: string,
    memberId: string,
    payload: ChangeMemberRoleDto,
  ): Promise<unknown> {
    return organizationApi.changeMemberRole(organizationId, memberId, payload);
  }

  async suspendMember(
    organizationId: string,
    memberId: string,
  ): Promise<unknown> {
    return organizationApi.suspendMember(organizationId, memberId);
  }

  async listPermissions(
    organizationId: string,
  ): Promise<OrganizationPermissionItem[]> {
    const dtos = await organizationApi.listPermissions(organizationId);
    return (Array.isArray(dtos) ? dtos : []).map((dto) =>
      this.mapPermission(dto),
    );
  }

  async listRoles(
    organizationId: string,
  ): Promise<OrganizationRoleDefinition[]> {
    const dtos = await organizationApi.listRoles(organizationId);
    return (Array.isArray(dtos) ? dtos : []).map((dto) => this.mapRole(dto));
  }

  async createRole(
    organizationId: string,
    payload: CreateOrganizationRoleDto,
  ): Promise<void> {
    await organizationApi.createRole(organizationId, payload);
  }

  async updateRole(
    organizationId: string,
    roleId: string,
    payload: UpdateOrganizationRoleDto,
  ): Promise<void> {
    await organizationApi.updateRole(organizationId, roleId, payload);
  }

  async getAnalytics(
    organizationId: string,
    snapshotDate?: string,
  ): Promise<OrgAnalyticsData> {
    const dto = await organizationApi.getAnalytics(
      organizationId,
      snapshotDate,
    );
    return this.mapAnalytics(dto);
  }

  private mapPublicProfile(
    dto: OrganizationPublicProfileDto,
  ): OrganizationPublicProfile {
    return OrganizationPublicProfile.fromDto(dto);
  }

  private mapApplicationSettings(
    dto: TeacherApplicationSettingsDto,
  ): TeacherApplicationSettings {
    return TeacherApplicationSettings.fromDto(dto);
  }

  private mapApplication(
    dto: TeacherApplicationDto,
  ): TeacherApplicationRecord {
    return TeacherApplicationRecord.fromDto(dto);
  }

  private mapMember(dto: OrganizationMemberDto): OrganizationMemberRecord {
    return OrganizationMemberRecord.fromDto(dto);
  }

  private mapPermission(
    dto: OrganizationPermissionResponseDto,
  ): OrganizationPermissionItem {
    return OrganizationPermissionItem.fromDto(dto);
  }

  private mapRole(
    dto: OrganizationRoleResponseDto,
  ): OrganizationRoleDefinition {
    return OrganizationRoleDefinition.fromDto(dto);
  }

  private mapAnalytics(dto: OrgAnalyticsResponseDto): OrgAnalyticsData {
    return OrgAnalyticsData.fromDto(dto);
  }
}

export const organizationRepository = new OrganizationRepository();
