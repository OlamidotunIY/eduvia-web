import type {
  ApplicationSubjectDto,
  ApplicationUserSummaryDto,
  ApproveApplicationDto,
  MarketplaceSetupStatusDto,
  TeacherApplicationDto,
  TeacherApplicationSettingsDto,
} from '@/shared/api/generated';

export type TeacherApplicationStatus =
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'auto_rejected';

export type BuiltInOrganizationRole = NonNullable<
  ApproveApplicationDto['role']
>;

export type TeacherApplicationProps = TeacherApplicationDto;

export class TeacherApplicationRecord {
  readonly id: string;
  readonly orgId: string;
  readonly applicantUserId: string;
  readonly applicant: ApplicationUserSummaryDto | null;
  readonly appliedSubjects: string[];
  readonly appliedSubjectDetails: ApplicationSubjectDto[];
  readonly status: TeacherApplicationStatus;
  readonly rejectionReason: string | null;
  readonly reviewedBy: string | null;
  readonly reviewer: ApplicationUserSummaryDto | null;
  readonly reviewedAt: string | null;
  readonly coverLetter: string | null;
  readonly qualifications: string | null;
  readonly assignedRole: string | null;
  readonly assignedRoleId: string | null;
  readonly assignedRoleName: string | null;
  readonly approvedSubjects: string[] | null;
  readonly approvedSubjectDetails: ApplicationSubjectDto[] | null;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(props: TeacherApplicationProps) {
    this.id = props.id;
    this.orgId = props.orgId;
    this.applicantUserId = props.applicantUserId;
    this.applicant = props.applicant ?? null;
    this.appliedSubjects = props.appliedSubjects ?? [];
    this.appliedSubjectDetails = props.appliedSubjectDetails ?? [];
    this.status = TeacherApplicationRecord.normalizeStatus(props.status);
    this.rejectionReason = props.rejectionReason ?? null;
    this.reviewedBy = props.reviewedBy ?? null;
    this.reviewer = props.reviewer ?? null;
    this.reviewedAt = props.reviewedAt ?? null;
    this.coverLetter = props.coverLetter ?? null;
    this.qualifications = props.qualifications ?? null;
    this.assignedRole = props.assignedRole ?? null;
    this.assignedRoleId = props.assignedRoleId ?? null;
    this.assignedRoleName = props.assignedRoleName ?? null;
    this.approvedSubjects = props.approvedSubjects ?? null;
    this.approvedSubjectDetails = props.approvedSubjectDetails ?? null;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static fromDto(dto: TeacherApplicationDto): TeacherApplicationRecord {
    return new TeacherApplicationRecord(dto);
  }

  private static normalizeStatus(status: string): TeacherApplicationStatus {
    switch (status) {
      case 'approved':
      case 'rejected':
      case 'auto_rejected':
      case 'pending_review':
        return status;
      default:
        return 'pending_review';
    }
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

  get activeSubjects(): ApplicationSubjectDto[] {
    if (this.isApproved() && this.approvedSubjectDetails?.length) {
      return this.approvedSubjectDetails;
    }
    return this.appliedSubjectDetails;
  }

  get applicantDisplayName(): string {
    return (
      this.applicant?.fullName?.trim() ||
      [this.applicant?.firstName, this.applicant?.lastName]
        .filter(Boolean)
        .join(' ')
        .trim() ||
      this.applicant?.email ||
      this.applicantUserId
    );
  }
}

export type TeacherApplicationSettingsProps = TeacherApplicationSettingsDto;

export class TeacherApplicationSettings {
  readonly organizationId: string;
  readonly acceptingTeachers: boolean;
  readonly marketplaceListed: boolean;
  readonly acceptingTeachersFor: string[];
  readonly setupStatus: MarketplaceSetupStatusDto;

  constructor(props: TeacherApplicationSettingsProps) {
    this.organizationId = props.organizationId;
    this.acceptingTeachers = props.acceptingTeachers;
    this.marketplaceListed = props.marketplaceListed;
    this.acceptingTeachersFor = props.acceptingTeachersFor ?? [];
    this.setupStatus = props.setupStatus;
  }

  static fromDto(
    dto: TeacherApplicationSettingsDto,
  ): TeacherApplicationSettings {
    return new TeacherApplicationSettings(dto);
  }

  get isReadyForEnrollment(): boolean {
    return this.setupStatus.readyForStudentEnrollment;
  }

  get isReadyForHiring(): boolean {
    return this.setupStatus.readyForTeacherHiring;
  }
}
