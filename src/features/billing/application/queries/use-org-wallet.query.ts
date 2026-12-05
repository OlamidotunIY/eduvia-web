import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api';
import type { OrgPayoutMethod, OrgPayoutProfile } from './use-org-payout-profile.query';

export interface OrgCurrencyBalance {
  currency: string;
  escrowMinor: number;
  estimatedOrgEscrowShareMinor: number;
  availableMinor: number;
  reservedMinor: number;
  totalPaidOutMinor: number;
}

export interface TuitionEscrowHoldItem {
  id: string;
  orgId: string;
  parentSubscriptionId: string | null;
  currency: string;
  grossAmountMinor: number;
  refundedAmountMinor: number;
  appliedPlatformFeeBps: number;
  totalPeriodLessons: number;
  periodStart: string;
  periodEnd: string;
  status: 'holding' | 'disputed' | 'settled' | 'fully_refunded';
  platformFeeSettledMinor: number | null;
  orgNetSettledMinor: number | null;
  settledAt: string | null;
  createdAt: string;
}

export interface OrgPayoutRequestItem {
  id: string;
  orgId: string;
  amountMinor: number;
  currency: string;
  status: 'pending' | 'processing' | 'paid' | 'failed' | 'cancelled';
  method: OrgPayoutMethod;
  externalReference: string | null;
  failureReason: string | null;
  processedAt: string | null;
  createdAt: string;
}

export interface LedgerJournalItem {
  id: string;
  journalType: string;
  currency: string;
  description: string;
  amountMinor: number;
  referenceType: string;
  referenceId: string;
  createdAt: string;
}

export interface OrgWalletSummary {
  balances: OrgCurrencyBalance[];
  payoutProfile: OrgPayoutProfile;
  escrowHolds: TuitionEscrowHoldItem[];
  payoutRequests: OrgPayoutRequestItem[];
  recentJournals: LedgerJournalItem[];
  minimumPayoutMinor: number;
}

export function useOrgWalletQuery(organizationId?: string) {
  return useQuery({
    queryKey: ['billing', 'wallet', organizationId],
    queryFn: async (): Promise<OrgWalletSummary> => {
      const res = await apiClient.get<OrgWalletSummary>(
        `/orgs/${organizationId}/billing/wallet`,
      );
      return res.data;
    },
    enabled: Boolean(organizationId),
  });
}
