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
import {
  OrgSubscriptionPlan,
  type AiTokenCheckoutIntentResult,
  type CreateTuitionCheckoutIntentPayload,
  type DirectInviteLinkResult,
  type IBillingRepository,
  type OrgBillingInvoiceItem,
  type ParentBillingHistoryItem,
  type ParentSubscriptionItem,
  type PlatformSubscriptionActionResult,
  type PlatformSubscriptionIntentResult,
  type TuitionCheckoutIntentResult,
} from '@/shared/domain';
import { billingApi } from '../rest/billing.api';

export class BillingRepository implements IBillingRepository {
  async getPlatformPlanCatalog(
    organizationId: string,
  ): Promise<PlatformPlanCatalogResponseDto> {
    return billingApi.getPlatformPlanCatalog(organizationId);
  }

  async getOrgBillingAccount(
    organizationId: string,
  ): Promise<OrgBillingAccountDto> {
    return billingApi.getOrgBillingAccount(organizationId);
  }

  async getConnectStatus(
    organizationId: string,
  ): Promise<ConnectAccountStatusDto> {
    return billingApi.getConnectStatus(organizationId);
  }

  async createConnectAccountSession(
    organizationId: string,
  ): Promise<ConnectAccountSessionResponseDto> {
    return billingApi.createConnectAccountSession(organizationId);
  }

  async listOrgPayouts(organizationId: string): Promise<OrgPayoutRecordDto[]> {
    const rows = await billingApi.listOrgPayouts(organizationId);
    return Array.isArray(rows) ? rows : [];
  }

  async listOrgTransactions(
    organizationId: string,
  ): Promise<PaymentTransactionDto[]> {
    const rows = await billingApi.listOrgTransactions(organizationId);
    return Array.isArray(rows) ? rows : [];
  }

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

  async updateOrgSubscriptionPlan(
    organizationId: string,
    planId: string,
    payload: UpdateSubscriptionPlanDto,
  ): Promise<{ success: boolean }> {
    return billingApi.updateOrgSubscriptionPlan(organizationId, planId, payload);
  }

  async listParentSubscriptions(): Promise<ParentSubscriptionItem[]> {
    const rows = await billingApi.listParentSubscriptions();
    return Array.isArray(rows) ? rows : [];
  }

  async listParentBillingHistory(): Promise<ParentBillingHistoryItem[]> {
    const rows = await billingApi.listParentBillingHistory();
    return Array.isArray(rows) ? rows : [];
  }

  async listOrgInvoices(
    organizationId: string,
  ): Promise<OrgBillingInvoiceItem[]> {
    const rows = await billingApi.listOrgInvoices(organizationId);
    return Array.isArray(rows) ? rows : [];
  }

  async createPlatformSubscriptionIntent(
    organizationId: string,
    payload: { tier: 'starter' | 'professional'; billingCycle: 'monthly' | 'yearly' },
  ): Promise<PlatformSubscriptionIntentResult> {
    return billingApi.createPlatformSubscriptionIntent(organizationId, payload);
  }

  async changePlatformSubscriptionPlan(
    organizationId: string,
    payload: { tier: 'starter' | 'professional'; billingCycle: 'monthly' | 'yearly' },
  ): Promise<PlatformSubscriptionActionResult> {
    return billingApi.changePlatformSubscriptionPlan(organizationId, payload);
  }

  async cancelPlatformSubscription(
    organizationId: string,
  ): Promise<PlatformSubscriptionActionResult> {
    return billingApi.cancelPlatformSubscription(organizationId);
  }

  async resumePlatformSubscription(
    organizationId: string,
  ): Promise<PlatformSubscriptionActionResult> {
    return billingApi.resumePlatformSubscription(organizationId);
  }

  async createBillingPortalSession(
    organizationId: string,
    returnUrl?: string,
  ): Promise<{ url: string }> {
    return billingApi.createBillingPortalSession(organizationId, returnUrl);
  }

  async createAiTokenCheckoutIntent(
    organizationId: string,
    packId: string,
  ): Promise<AiTokenCheckoutIntentResult> {
    return billingApi.createAiTokenCheckoutIntent(organizationId, packId);
  }

  async createDirectInviteLink(
    organizationId: string,
  ): Promise<DirectInviteLinkResult> {
    return billingApi.createDirectInviteLink(organizationId);
  }

  async createTuitionCheckoutIntent(
    payload: CreateTuitionCheckoutIntentPayload,
  ): Promise<TuitionCheckoutIntentResult> {
    return billingApi.createTuitionCheckoutIntent(payload);
  }

  async pauseParentSubscription(subscriptionId: string): Promise<void> {
    return billingApi.pauseParentSubscription(subscriptionId);
  }

  async resumeParentSubscription(subscriptionId: string): Promise<void> {
    return billingApi.resumeParentSubscription(subscriptionId);
  }

  async cancelParentSubscription(
    subscriptionId: string,
    reason?: string,
  ): Promise<void> {
    return billingApi.cancelParentSubscription(subscriptionId, reason);
  }

  private mapSubscriptionPlan(dto: SubscriptionPlanDto): OrgSubscriptionPlan {
    return OrgSubscriptionPlan.fromDto(dto);
  }
}

export const billingRepository = new BillingRepository();
