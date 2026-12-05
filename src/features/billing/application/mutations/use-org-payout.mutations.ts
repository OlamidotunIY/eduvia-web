import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/shared/api';
import type {
  OrgPayoutMethod,
  OrgPayoutProfile,
  OrgPayoutSchedule,
} from '../queries/use-org-payout-profile.query';
import type { OrgPayoutRequestItem } from '../queries/use-org-wallet.query';

export interface UpsertOrgPayoutProfilePayload {
  method: OrgPayoutMethod;
  country: string;
  currency: string;
  accountHolderName: string;
  payoutEmail?: string;
  bankName?: string;
  accountNumber?: string;
  routingCode?: string;
  swiftBic?: string;
  payoutSchedule?: OrgPayoutSchedule;
}

export function useUpsertOrgPayoutProfileMutation(organizationId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: UpsertOrgPayoutProfilePayload,
    ): Promise<OrgPayoutProfile> => {
      const res = await apiClient.put<OrgPayoutProfile>(
        `/orgs/${organizationId}/billing/payout-profile`,
        payload,
      );
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['billing', 'payout-profile', organizationId], data);
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'wallet', organizationId],
      });
    },
  });
}

export function useRequestOrgPayoutMutation(organizationId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      amountMinor: number;
      currency: string;
    }): Promise<OrgPayoutRequestItem> => {
      const res = await apiClient.post<OrgPayoutRequestItem>(
        `/orgs/${organizationId}/billing/payout-requests`,
        payload,
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'wallet', organizationId],
      });
    },
  });
}
