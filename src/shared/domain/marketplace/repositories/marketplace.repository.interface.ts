import type {
  MarketplaceSubjectDto,
  ReceiveTeacherApplicationDto,
} from '@/shared/api/generated';
import type {
  MarketplaceOrganization,
  MarketplaceOrganizationDetail,
} from '../entities/marketplace-organization.entity';
import type { MarketplaceTeacherProfile } from '../entities/marketplace-teacher-profile.entity';
import type { MyTeacherApplication } from '../entities/my-teacher-application.entity';

export interface IMarketplaceRepository {
  listPublicOrganizations(): Promise<MarketplaceOrganization[]>;
  getPublicOrganization(
    slugOrId: string,
  ): Promise<MarketplaceOrganizationDetail>;
  listPublicOrganizationSubjects(
    organizationId: string,
  ): Promise<MarketplaceSubjectDto[]>;
  getPublicTeacherProfile(userId: string): Promise<MarketplaceTeacherProfile>;
  listMyApplications(): Promise<MyTeacherApplication[]>;
  applyToOrganization(
    organizationId: string,
    payload: ReceiveTeacherApplicationDto,
  ): Promise<void>;
}
