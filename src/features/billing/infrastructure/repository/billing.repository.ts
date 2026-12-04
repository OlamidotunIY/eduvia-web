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
  type IBillingRepository,
  type ParentBillingHistoryItem,
  type ParentSubscriptionItem,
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

  private mapSubscriptionPlan(dto: SubscriptionPlanDto): OrgSubscriptionPlan {
    return OrgSubscriptionPlan.fromDto(dto);
  }
}

export const billingRepository = new BillingRepository();
