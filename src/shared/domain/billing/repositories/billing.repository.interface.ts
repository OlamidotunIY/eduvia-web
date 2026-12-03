import type {
  CreateSubscriptionPlanDto,
  CreateSubscriptionPlanResponseDto,
} from '@/shared/api/generated';
import type { OrgSubscriptionPlan } from '../entities/org-subscription-plan.entity';

export interface IBillingRepository {
  listOrgSubscriptionPlans(
    organizationId: string,
    activeOnly?: boolean,
  ): Promise<OrgSubscriptionPlan[]>;
  createOrgSubscriptionPlan(
    organizationId: string,
    payload: CreateSubscriptionPlanDto,
  ): Promise<CreateSubscriptionPlanResponseDto>;
}
