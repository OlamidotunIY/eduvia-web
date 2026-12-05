import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api';

export type OrgPayoutMethod =
  | 'bank_transfer'
  | 'wise'
  | 'paypal'
  | 'interac'
  | 'mobile_money';

export type OrgPayoutSchedule = 'on_demand' | 'monthly';

export interface OrgPayoutProfile {
  id: string | null;
  orgId: string;
  method: OrgPayoutMethod;
  country: string;
  currency: string;
  accountHolderName: string;
  payoutEmail: string | null;
  bankName: string | null;
  accountNumberMasked: string | null;
  routingCodeMasked: string | null;
  payoutSchedule: OrgPayoutSchedule;
  isConfigured: boolean;
  minimumPayoutMinor: number;
  updatedAt: string | null;
}

export function useOrgPayoutProfileQuery(organizationId?: string) {
  return useQuery({
    queryKey: ['billing', 'payout-profile', organizationId],
    queryFn: async (): Promise<OrgPayoutProfile> => {
      const res = await apiClient.get<OrgPayoutProfile>(
        `/orgs/${organizationId}/billing/payout-profile`,
      );
      return res.data;
    },
    enabled: Boolean(organizationId),
  });
}
