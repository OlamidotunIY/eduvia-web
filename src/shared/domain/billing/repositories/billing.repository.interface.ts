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
  hostedInvoiceUrl?: string | null;
  invoicePdfUrl?: string | null;
}

export interface PlatformSubscriptionIntentResult {
  subscriptionId: string;
  stripeSubscriptionId: string;
  clientSecret: string;
  amountDue: number;
  currency: string;
  tier: string;
  billingCycle: string;
}

export interface PlatformSubscriptionActionResult {
  stripeSubscriptionId: string;
  status: string;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
}

export interface AiTokenCheckoutIntentResult {
  paymentIntentId: string;
  clientSecret: string;
  amount: number;
  currency: string;
  tokens: number;
  packId: string;
}

export interface OrgBillingInvoiceItem {
  id: string;
  stripeInvoiceId: string;
  invoiceNumber: string | null;
  kind: string;
  status: string;
  total: number;
  amountPaid: number;
  currency: string;
  hostedInvoiceUrl: string | null;
  invoicePdfUrl: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface DirectInviteLinkResult {
  inviteToken: string;
  orgId: string;
  slug: string | null;
  directInviteFeePercent: number;
}

export interface CreateTuitionCheckoutIntentPayload {
  orgId: string;
  planId: string;
  studentId: string;
  subjectId: string;
  extraLessonsPerWeek?: number;
  selectedFormat?: 'group' | 'one_on_one';
  discountCode?: string;
  inviteToken?: string;
}

export interface TuitionCheckoutIntentResult {
  subscriptionId: string;
  stripeSubscriptionId: string;
  clientSecret: string;
  amountDue: number;
  currency: string;
  acquisitionSource: 'marketplace' | 'direct_invite';
  appliedPlatformFeeBps: number;
  basePriceMinor: number;
  extraLessonsCostMinor: number;
  oneOnOneCostMinor: number;
  totalPriceMinor: number;
  totalLessonsPerWeek: number;
  totalLessonsPerInterval: number;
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
  listOrgInvoices(organizationId: string): Promise<OrgBillingInvoiceItem[]>;
  createPlatformSubscriptionIntent(
    organizationId: string,
    payload: { tier: 'starter' | 'professional'; billingCycle: 'monthly' | 'yearly' },
  ): Promise<PlatformSubscriptionIntentResult>;
  changePlatformSubscriptionPlan(
    organizationId: string,
    payload: { tier: 'starter' | 'professional'; billingCycle: 'monthly' | 'yearly' },
  ): Promise<PlatformSubscriptionActionResult>;
  cancelPlatformSubscription(
    organizationId: string,
  ): Promise<PlatformSubscriptionActionResult>;
  resumePlatformSubscription(
    organizationId: string,
  ): Promise<PlatformSubscriptionActionResult>;
  createBillingPortalSession(
    organizationId: string,
    returnUrl?: string,
  ): Promise<{ url: string }>;
  createAiTokenCheckoutIntent(
    organizationId: string,
    packId: string,
  ): Promise<AiTokenCheckoutIntentResult>;
  createDirectInviteLink(organizationId: string): Promise<DirectInviteLinkResult>;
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
  createTuitionCheckoutIntent(
    payload: CreateTuitionCheckoutIntentPayload,
  ): Promise<TuitionCheckoutIntentResult>;
  pauseParentSubscription(subscriptionId: string): Promise<void>;
  resumeParentSubscription(subscriptionId: string): Promise<void>;
  cancelParentSubscription(
    subscriptionId: string,
    reason?: string,
  ): Promise<void>;
}
