import type {
  AiTokenCheckoutIntentResult,
  CreateTuitionCheckoutIntentPayload,
  DirectInviteLinkResult,
  OrgBillingInvoiceItem,
  ParentBillingHistoryItem,
  ParentSubscriptionItem,
  PlatformSubscriptionActionResult,
  PlatformSubscriptionIntentResult,
  TuitionCheckoutIntentResult,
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

  listOrgInvoices: (organizationId: string) =>
    apiClient
      .get<OrgBillingInvoiceItem[]>(`/orgs/${organizationId}/billing/invoices`)
      .then((r) => r.data),

  createPlatformSubscriptionIntent: (
    organizationId: string,
    payload: { tier: 'starter' | 'professional'; billingCycle: 'monthly' | 'yearly' },
  ) =>
    apiClient
      .post<PlatformSubscriptionIntentResult>(
        `/orgs/${organizationId}/billing/platform-subscription/checkout-intent`,
        payload,
      )
      .then((r) => r.data),

  changePlatformSubscriptionPlan: (
    organizationId: string,
    payload: { tier: 'starter' | 'professional'; billingCycle: 'monthly' | 'yearly' },
  ) =>
    apiClient
      .post<PlatformSubscriptionActionResult>(
        `/orgs/${organizationId}/billing/platform-subscription/change-plan`,
        payload,
      )
      .then((r) => r.data),

  cancelPlatformSubscription: (organizationId: string) =>
    apiClient
      .post<PlatformSubscriptionActionResult>(
        `/orgs/${organizationId}/billing/platform-subscription/cancel`,
      )
      .then((r) => r.data),

  resumePlatformSubscription: (organizationId: string) =>
    apiClient
      .post<PlatformSubscriptionActionResult>(
        `/orgs/${organizationId}/billing/platform-subscription/resume`,
      )
      .then((r) => r.data),

  createBillingPortalSession: (organizationId: string, returnUrl?: string) =>
    apiClient
      .post<{ url: string }>(`/orgs/${organizationId}/billing/portal-session`, {
        returnUrl,
      })
      .then((r) => r.data),

  createAiTokenCheckoutIntent: (organizationId: string, packId: string) =>
    apiClient
      .post<AiTokenCheckoutIntentResult>(
        `/orgs/${organizationId}/billing/ai-tokens/checkout-intent`,
        { packId },
      )
      .then((r) => r.data),

  createDirectInviteLink: (organizationId: string) =>
    apiClient
      .post<DirectInviteLinkResult>(
        `/orgs/${organizationId}/billing/direct-invite-link`,
      )
      .then((r) => r.data),

  createTuitionCheckoutIntent: (payload: CreateTuitionCheckoutIntentPayload) =>
    apiClient
      .post<TuitionCheckoutIntentResult>(
        '/subscriptions/checkout-intent',
        payload,
      )
      .then((r) => r.data),

  pauseParentSubscription: (subscriptionId: string) =>
    apiClient
      .post(`/subscriptions/${subscriptionId}/pause`)
      .then(() => undefined),

  resumeParentSubscription: (subscriptionId: string) =>
    apiClient
      .post(`/subscriptions/${subscriptionId}/resume`)
      .then(() => undefined),

  cancelParentSubscription: (subscriptionId: string, reason?: string) =>
    apiClient
      .post(`/subscriptions/${subscriptionId}/cancel`, { reason })
      .then(() => undefined),
};
