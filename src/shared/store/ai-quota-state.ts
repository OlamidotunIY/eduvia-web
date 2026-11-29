import { create } from 'zustand';

export interface OrgAiQuotaSummary {
  orgId: string;
  planTier?: string;
  monthlyLimit: number;
  monthlyUsed: number;
  purchasedBalance: number;
  tokensRemaining: number;
  maxAiModelTier?: string;
}

interface AiQuotaState {
  quotasByOrg: Record<string, OrgAiQuotaSummary>;
  setQuota: (quota: OrgAiQuotaSummary) => void;
  updateUsage: (
    orgId: string,
    patch: Partial<Omit<OrgAiQuotaSummary, 'orgId'>>,
  ) => void;
}

export const aiQuotaStore = create<AiQuotaState>((set) => ({
  quotasByOrg: {},
  setQuota: (quota) =>
    set((state) => ({
      quotasByOrg: {
        ...state.quotasByOrg,
        [quota.orgId]: {
          ...state.quotasByOrg[quota.orgId],
          ...quota,
        },
      },
    })),
  updateUsage: (orgId, patch) =>
    set((state) => {
      const existing = state.quotasByOrg[orgId];
      const monthlyLimit = patch.monthlyLimit ?? existing?.monthlyLimit;
      const monthlyUsed = patch.monthlyUsed ?? existing?.monthlyUsed;
      const purchasedBalance =
        patch.purchasedBalance ?? existing?.purchasedBalance;
      const tokensRemaining =
        patch.tokensRemaining ?? existing?.tokensRemaining;

      if (
        monthlyLimit === undefined ||
        monthlyUsed === undefined ||
        purchasedBalance === undefined ||
        tokensRemaining === undefined
      ) {
        return state;
      }

      return {
        quotasByOrg: {
          ...state.quotasByOrg,
          [orgId]: {
            orgId,
            monthlyLimit,
            monthlyUsed,
            purchasedBalance,
            tokensRemaining,
            planTier: patch.planTier ?? existing?.planTier,
            maxAiModelTier: patch.maxAiModelTier ?? existing?.maxAiModelTier,
          },
        },
      };
    }),
}));
