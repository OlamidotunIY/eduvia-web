import { apiClient } from '@/shared/api';
import type {
  CreateSubscriptionPlanDto,
  CreateSubscriptionPlanResponseDto,
  SubscriptionPlanDto,
} from '@/shared/api/generated';

export const billingApi = {
  listOrgSubscriptionPlans: (organizationId: string, activeOnly = true) =>
    apiClient
      .get<SubscriptionPlanDto[]>(
        `/orgs/${organizationId}/subscription-plans`,
        { params: { activeOnly: String(activeOnly) } },
      )
      .then((r) => r.data),

  createOrgSubscriptionPlan: (
    organizationId: string,
    payload: CreateSubscriptionPlanDto,
  ) =>
    apiClient
      .post<CreateSubscriptionPlanResponseDto>(
        `/orgs/${organizationId}/subscription-plans`,
        payload,
      )
      .then((r) => r.data),
};
