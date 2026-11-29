import type {
  MarketplaceOrganization,
  MarketplaceOrganizationDetail,
  MarketplaceSubjectItem,
} from '../entities/marketplace-organization.entity';
import type { OrganizationRoleDefinition } from '../entities/organization-role.entity';
import type { OrganizationPermissionDefinition } from '../entities/organization-permission.entity';
import type { OrgAnalyticsEntity } from '../entities/org-analytics.entity';
import type {
  ApplyToOrganizationInput,
  ApproveTeacherApplicationInput,
  MyTeacherApplication,
  RejectTeacherApplicationInput,
  TeacherApplicationRecord,
  TeacherApplicationSettings,
  TeacherApplicationStatus,
} from '../entities/teacher-application.entity';
import type {
  CreateOrganizationDto,
  CreateOrganizationRoleDto,
  UpdateOrganizationDto,
  UpdateOrganizationRoleDto,
  SendInvitationDto,
  ChangeMemberRoleDto,
} from '@/shared/api/generated';
import type { OrganizationMemberRecord } from '../entities/organization-member.entity';

export interface OrganizationPublicProfileRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  coverImageUrl?: string | null;
  marketplaceFaqs?: Array<{ question: string; answer: string }>;
  websiteUrl: string | null;
  contactEmail: string;
  country: string;
  timezone: string;
  status: string;
  marketplaceListed: boolean;
  acceptingTeachers: boolean;
}

export interface UpdateOrganizationProfilePayload extends UpdateOrganizationDto {
  coverImageUrl?: string | null;
  marketplaceFaqs?: Array<{ question: string; answer: string }>;
}

export interface UpdateMarketplaceApplicationSettingsPayload {
  acceptingTeachers?: boolean;
  marketplaceListed?: boolean;
  acceptingTeachersFor?: string[];
}

export abstract class IOrganizationRepository {
  abstract create(input: CreateOrganizationDto): Promise<void>;
  abstract getBySlug(slug: string): Promise<OrganizationPublicProfileRecord | null>;
  abstract updateProfile(
    organizationId: string,
    input: UpdateOrganizationProfilePayload,
  ): Promise<void>;
  abstract listMarketplace(): Promise<MarketplaceOrganization[]>;
  abstract getMarketplaceOrganizationDetail(slugOrId: string): Promise<MarketplaceOrganizationDetail>;
  abstract listMyApplications(): Promise<MyTeacherApplication[]>;
  abstract listMarketplaceOrganizationSubjects(organizationId: string): Promise<MarketplaceSubjectItem[]>;
  abstract apply(organizationId: string, input?: ApplyToOrganizationInput): Promise<void>;
  abstract listApplications(
    organizationId: string,
    status?: TeacherApplicationStatus,
  ): Promise<TeacherApplicationRecord[]>;
  abstract getApplicationSettings(organizationId: string): Promise<TeacherApplicationSettings>;
  abstract updateApplicationSettings(
    organizationId: string,
    input: UpdateMarketplaceApplicationSettingsPayload,
  ): Promise<TeacherApplicationSettings>;
  abstract approveApplication(
    organizationId: string,
    applicationId: string,
    input?: ApproveTeacherApplicationInput,
  ): Promise<unknown>;
  abstract rejectApplication(
    organizationId: string,
    applicationId: string,
    input?: RejectTeacherApplicationInput,
  ): Promise<unknown>;
  abstract selectActive(organizationId: string): Promise<void>;
  abstract listRoles(organizationId: string): Promise<OrganizationRoleDefinition[]>;
  abstract listPermissions(organizationId: string): Promise<OrganizationPermissionDefinition[]>;
  abstract provisionRoles(organizationId: string): Promise<void>;
  abstract createRole(organizationId: string, input: CreateOrganizationRoleDto): Promise<void>;
  abstract updateRole(organizationId: string, roleId: string, input: UpdateOrganizationRoleDto): Promise<void>;
  abstract listMembers(organizationId: string): Promise<OrganizationMemberRecord[]>;
  abstract inviteMember(organizationId: string, input: SendInvitationDto): Promise<unknown>;
  abstract changeMemberRole(organizationId: string, userId: string, input: ChangeMemberRoleDto): Promise<unknown>;
  abstract suspendMember(organizationId: string, userId: string): Promise<unknown>;
  abstract getAnalytics(organizationId: string, date?: string): Promise<OrgAnalyticsEntity>;
}
