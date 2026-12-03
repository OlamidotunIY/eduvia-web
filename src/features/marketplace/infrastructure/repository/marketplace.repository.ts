import type {
  MarketplaceOrganizationDetailDto,
  MarketplaceOrganizationDto,
  MarketplaceSubjectDto,
  MarketplaceTeacherProfileDto,
  MyTeacherApplicationDto,
  ReceiveTeacherApplicationDto,
} from '@/shared/api/generated';
import {
  MarketplaceOrganization,
  MarketplaceOrganizationDetail,
  MarketplaceTeacherProfile,
  MyTeacherApplication,
  type IMarketplaceRepository,
} from '@/shared/domain';
import { marketplaceApi } from '../rest/marketplace.api';

export class MarketplaceRepository implements IMarketplaceRepository {
  async listPublicOrganizations(): Promise<MarketplaceOrganization[]> {
    const dtos = await marketplaceApi.listPublicOrganizations();
    return (Array.isArray(dtos) ? dtos : []).map((dto) =>
      this.mapOrganization(dto),
    );
  }

  async getPublicOrganization(
    slugOrId: string,
  ): Promise<MarketplaceOrganizationDetail> {
    const dto = await marketplaceApi.getPublicOrganization(slugOrId);
    return this.mapOrganizationDetail(dto);
  }

  async listPublicOrganizationSubjects(
    organizationId: string,
  ): Promise<MarketplaceSubjectDto[]> {
    const dtos =
      await marketplaceApi.listPublicOrganizationSubjects(organizationId);
    return Array.isArray(dtos) ? dtos : [];
  }

  async getPublicTeacherProfile(
    userId: string,
  ): Promise<MarketplaceTeacherProfile> {
    const dto = await marketplaceApi.getPublicTeacherProfile(userId);
    return this.mapTeacherProfile(dto);
  }

  async listMyApplications(): Promise<MyTeacherApplication[]> {
    const dtos = await marketplaceApi.listMyApplications();
    return (Array.isArray(dtos) ? dtos : []).map((dto) =>
      this.mapMyApplication(dto),
    );
  }

  async applyToOrganization(
    organizationId: string,
    payload: ReceiveTeacherApplicationDto,
  ): Promise<void> {
    await marketplaceApi.applyToOrganization(organizationId, payload);
  }

  private mapOrganization(
    dto: MarketplaceOrganizationDto,
  ): MarketplaceOrganization {
    return MarketplaceOrganization.fromDto(dto);
  }

  private mapOrganizationDetail(
    dto: MarketplaceOrganizationDetailDto,
  ): MarketplaceOrganizationDetail {
    return MarketplaceOrganizationDetail.fromDto(dto);
  }

  private mapTeacherProfile(
    dto: MarketplaceTeacherProfileDto,
  ): MarketplaceTeacherProfile {
    return MarketplaceTeacherProfile.fromDto(dto);
  }

  private mapMyApplication(
    dto: MyTeacherApplicationDto,
  ): MyTeacherApplication {
    return MyTeacherApplication.fromDto(dto);
  }
}

export const marketplaceRepository = new MarketplaceRepository();
