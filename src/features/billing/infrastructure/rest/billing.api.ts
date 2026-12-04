import type {
  ParentBillingHistoryItem,
  ParentSubscriptionItem,
} from '@/shared/domain';
import { apiClient } from '@/shared/api';
import type {
  ConnectAccountSessionResponseDto,
  ConnectAccountStatusDto,
  CreateSubscriptionPlanDto,
  CreateSubscriptionPlanResponseDto,
  OrgBillingAccountDto,
  OrgPayoutRecordDto,
  PaymentTransactionDto,
  PlatformPlanCatalogResponseDto,
  SubscriptionPlanDto,
  UpdateSubscriptionPlanDto,
} from '@/shared/api/generated';

export const billingApi = {
  getPlatformPlanCatalog: (organizationId: string) =>
    apiClient
      .get<PlatformPlanCatalogResponseDto>(
        `/orgs/${organizationId}/billing/plans`,
      )
      .then((r) => r.data),

  getOrgBillingAccount: (organizationId: string) =>
    apiClient
      .get<OrgBillingAccountDto>(`/orgs/${organizationId}/billing`)
      .then((r) => r.data),

  getConnectStatus: (organizationId: string) =>
    apiClient
      .get<ConnectAccountStatusDto>(
        `/orgs/${organizationId}/billing/connect/status`,
      )
      .then((r) => r.data),

  createConnectAccountSession: (organizationId: string) =>
    apiClient
      .post<ConnectAccountSessionResponseDto>(
        `/orgs/${organizationId}/billing/connect/account-session`,
      )
      .then((r) => r.data),

  listOrgPayouts: (organizationId: string) =>
    apiClient
      .get<OrgPayoutRecordDto[]>(`/orgs/${organizationId}/billing/payouts`)
      .then((r) => r.data),

  listOrgTransactions: (organizationId: string) =>
    apiClient
      .get<PaymentTransactionDto[]>(
        `/orgs/${organizationId}/billing/transactions`,
      )
      .then((r) => r.data),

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

  updateOrgSubscriptionPlan: (
    organizationId: string,
    planId: string,
    payload: UpdateSubscriptionPlanDto,
  ) =>
    apiClient
      .patch<{ success: boolean }>(
        `/orgs/${organizationId}/subscription-plans/${planId}`,
        payload,
      )
      .then((r) => r.data),

  listParentSubscriptions: () =>
    apiClient
      .get<ParentSubscriptionItem[]>('/subscriptions')
      .then((r) => r.data),

  listParentBillingHistory: () =>
    apiClient
      .get<ParentBillingHistoryItem[]>('/billing/history')
      .then((r) => r.data),
};
