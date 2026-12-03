import type {
  ApplicationSubjectDto,
  MyTeacherApplicationDto,
} from '@/shared/api/generated';
import type { TeacherApplicationStatus } from '../../organization/entities/teacher-application.entity';

export type MyTeacherApplicationProps = MyTeacherApplicationDto;

export class MyTeacherApplication {
  readonly id: string;
  readonly orgId: string;
  readonly orgName: string;
  readonly orgSlug: string;
  readonly orgLogoUrl: string | null;
  readonly orgCountry: string | null;
  readonly appliedSubjects: string[];
  readonly appliedSubjectDetails: ApplicationSubjectDto[];
  readonly status: TeacherApplicationStatus;
  readonly rejectionReason: string | null;
  readonly coverLetter: string | null;
  readonly qualifications: string | null;
  readonly reviewedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(props: MyTeacherApplicationProps) {
    this.id = props.id;
    this.orgId = props.orgId;
    this.orgName = props.orgName;
    this.orgSlug = props.orgSlug;
    this.orgLogoUrl = props.orgLogoUrl ?? null;
    this.orgCountry = props.orgCountry ?? null;
    this.appliedSubjects = props.appliedSubjects ?? [];
    this.appliedSubjectDetails = props.appliedSubjectDetails ?? [];
    this.status = MyTeacherApplication.normalizeStatus(props.status);
    this.rejectionReason = props.rejectionReason ?? null;
    this.coverLetter = props.coverLetter ?? null;
    this.qualifications = props.qualifications ?? null;
    this.reviewedAt = props.reviewedAt ?? null;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static fromDto(dto: MyTeacherApplicationDto): MyTeacherApplication {
    return new MyTeacherApplication(dto);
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
}
