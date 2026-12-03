import type {
  CreateSubscriptionPlanDto,
  CreateSubscriptionPlanResponseDto,
  SubscriptionPlanDto,
} from '@/shared/api/generated';
import { OrgSubscriptionPlan, type IBillingRepository } from '@/shared/domain';
import { billingApi } from '../rest/billing.api';

export class BillingRepository implements IBillingRepository {
  async listOrgSubscriptionPlans(
    organizationId: string,
    activeOnly = true,
  ): Promise<OrgSubscriptionPlan[]> {
    const dtos = await billingApi.listOrgSubscriptionPlans(
      organizationId,
      activeOnly,
    );
    return (Array.isArray(dtos) ? dtos : []).map((dto) =>
      this.mapSubscriptionPlan(dto),
    );
  }

  async createOrgSubscriptionPlan(
    organizationId: string,
    payload: CreateSubscriptionPlanDto,
  ): Promise<CreateSubscriptionPlanResponseDto> {
    return billingApi.createOrgSubscriptionPlan(organizationId, payload);
  }

  private mapSubscriptionPlan(dto: SubscriptionPlanDto): OrgSubscriptionPlan {
    return OrgSubscriptionPlan.fromDto(dto);
  }
}

export const billingRepository = new BillingRepository();
