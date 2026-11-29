import type { MyTeacherApplicationDto } from '@/shared/api/generated';

export type TeacherApplicationStatus =
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'auto_rejected';

export interface ApplicationUserSummary {
  id: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  email: string | null;
  image: string | null;
  avatarUrl: string | null;
}

export interface ApplicationSubjectItem {
  id: string;
  name: string;
}

export interface TeacherApplicationRecord {
  id: string;
  orgId: string;
  applicantUserId: string;
  applicant: ApplicationUserSummary | null;
  appliedSubjects: string[];
  appliedSubjectDetails: ApplicationSubjectItem[];
  status: TeacherApplicationStatus;
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewer: ApplicationUserSummary | null;
  reviewedAt: string | null;
  coverLetter: string | null;
  qualifications: string | null;
  assignedRole: string | null;
  assignedRoleId: string | null;
  assignedRoleName: string | null;
  approvedSubjects: string[] | null;
  approvedSubjectDetails: ApplicationSubjectItem[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceSetupStatus {
  hasName: boolean;
  hasDescription: boolean;
  hasCoverImage: boolean;
  activePlansCount: number;
  activeSubjectsCount: number;
  hiringSubjectsCount: number;
  readyForStudentEnrollment: boolean;
  readyForTeacherHiring: boolean;
}

export interface TeacherApplicationSettings {
  organizationId: string;
  acceptingTeachers: boolean;
  marketplaceListed: boolean;
  acceptingTeachersFor: string[];
  setupStatus: MarketplaceSetupStatus;
}

export interface ApplyToOrganizationInput {
  appliedSubjects: string[];
  coverLetter?: string | null;
  qualifications?: string | null;
}

export interface ApproveTeacherApplicationInput {
  approvedSubjects?: string[];
  role?: string;
  roleId?: string;
}

export interface RejectTeacherApplicationInput {
  reason?: string | null;
}

export class MyTeacherApplication {
  readonly id: string;
  readonly orgId: string;
  readonly orgName: string;
  readonly orgSlug: string;
  readonly orgLogoUrl: string | null;
  readonly orgCountry: string | null;
  readonly appliedSubjects: string[];
  readonly appliedSubjectDetails: ApplicationSubjectItem[];
  readonly status: TeacherApplicationStatus;
  readonly rejectionReason: string | null;
  readonly coverLetter: string | null;
  readonly qualifications: string | null;
  readonly reviewedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(dto: MyTeacherApplicationDto) {
    this.id = dto.id;
    this.orgId = dto.orgId;
    this.orgName = dto.orgName;
    this.orgSlug = dto.orgSlug;
    this.orgLogoUrl = dto.orgLogoUrl ?? null;
    this.orgCountry = dto.orgCountry ?? null;
    this.appliedSubjects = dto.appliedSubjects;
    this.appliedSubjectDetails = dto.appliedSubjectDetails;
    this.status = (dto.status as TeacherApplicationStatus) ?? 'pending_review';
    this.rejectionReason = dto.rejectionReason ?? null;
    this.coverLetter = dto.coverLetter ?? null;
    this.qualifications = dto.qualifications ?? null;
    this.reviewedAt = dto.reviewedAt ?? null;
    this.createdAt = dto.createdAt;
    this.updatedAt = dto.updatedAt;
  }

  static fromDto(dto: MyTeacherApplicationDto): MyTeacherApplication {
    return new MyTeacherApplication(dto);
  }

  isPending(): boolean {
    return this.status === 'pending_review';
  }

  isApproved(): boolean {
    return this.status === 'approved';
  }

  isRejected(): boolean {
    return this.status === 'rejected' || this.status === 'auto_rejected';
  }
}
