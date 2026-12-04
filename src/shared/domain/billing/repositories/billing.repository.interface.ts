import type {
  ConnectAccountSessionResponseDto,
  ConnectAccountStatusDto,
  CreateSubscriptionPlanDto,
  CreateSubscriptionPlanResponseDto,
  OrgBillingAccountDto,
  OrgPayoutRecordDto,
  PaymentTransactionDto,
  PlatformPlanCatalogResponseDto,
  UpdateSubscriptionPlanDto,
} from '@/shared/api/generated';
import type { OrgSubscriptionPlan } from '../entities/org-subscription-plan.entity';

export interface ParentSubscriptionItem {
  id: string;
  orgId: string;
  planId: string;
  studentId?: string | null;
  status: string;
  priceAmount?: number;
  currency?: string;
  billingInterval?: string;
  currentPeriodEnd?: string | null;
  planName?: string;
}

export interface ParentBillingHistoryItem {
  id: string;
  invoiceNumber: string;
  childName?: string;
  orgName?: string;
  subjectName?: string;
  amount: number;
  currency: string;
  date: string;
  status: string;
}

export interface IBillingRepository {
  getPlatformPlanCatalog(
    organizationId: string,
  ): Promise<PlatformPlanCatalogResponseDto>;
  getOrgBillingAccount(organizationId: string): Promise<OrgBillingAccountDto>;
  getConnectStatus(organizationId: string): Promise<ConnectAccountStatusDto>;
  createConnectAccountSession(
    organizationId: string,
  ): Promise<ConnectAccountSessionResponseDto>;
  listOrgPayouts(organizationId: string): Promise<OrgPayoutRecordDto[]>;
  listOrgTransactions(organizationId: string): Promise<PaymentTransactionDto[]>;
  listOrgSubscriptionPlans(
    organizationId: string,
    activeOnly?: boolean,
  ): Promise<OrgSubscriptionPlan[]>;
  createOrgSubscriptionPlan(
    organizationId: string,
    payload: CreateSubscriptionPlanDto,
  ): Promise<CreateSubscriptionPlanResponseDto>;
  updateOrgSubscriptionPlan(
    organizationId: string,
    planId: string,
    payload: UpdateSubscriptionPlanDto,
  ): Promise<{ success: boolean }>;
  listParentSubscriptions(): Promise<ParentSubscriptionItem[]>;
  listParentBillingHistory(): Promise<ParentBillingHistoryItem[]>;
}
