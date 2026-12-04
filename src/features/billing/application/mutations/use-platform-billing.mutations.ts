import { useMutation, useQueryClient } from '@tanstack/react-query';
import { billingRepository } from '../../infrastructure';

export function useCreatePlatformSubscriptionIntentMutation(
  organizationId?: string,
) {
  return useMutation({
    mutationFn: (payload: {
      tier: 'starter' | 'professional';
      billingCycle: 'monthly' | 'yearly';
    }) => {
      if (!organizationId) {
        throw new Error('Organization is required.');
      }
      return billingRepository.createPlatformSubscriptionIntent(
        organizationId,
        payload,
      );
    },
  });
}

export function useChangePlatformSubscriptionPlanMutation(
  organizationId?: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      tier: 'starter' | 'professional';
      billingCycle: 'monthly' | 'yearly';
    }) => {
      if (!organizationId) {
        throw new Error('Organization is required.');
      }
      return billingRepository.changePlatformSubscriptionPlan(
        organizationId,
        payload,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'org-account', organizationId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'org-invoices', organizationId],
      });
    },
  });
}

export function useCancelPlatformSubscriptionMutation(organizationId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => {
      if (!organizationId) throw new Error('Organization is required.');
      return billingRepository.cancelPlatformSubscription(organizationId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'org-account', organizationId],
      });
    },
  });
}

export function useResumePlatformSubscriptionMutation(organizationId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => {
      if (!organizationId) throw new Error('Organization is required.');
      return billingRepository.resumePlatformSubscription(organizationId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'org-account', organizationId],
      });
    },
  });
}

export function useCreateBillingPortalSessionMutation(organizationId?: string) {
  return useMutation({
    mutationFn: (returnUrl?: string) => {
      if (!organizationId) throw new Error('Organization is required.');
      return billingRepository.createBillingPortalSession(
        organizationId,
        returnUrl,
      );
    },
  });
}

export function useCreateAiTokenCheckoutIntentMutation(
  organizationId?: string,
) {
  return useMutation({
    mutationFn: (packId: string) => {
      if (!organizationId) throw new Error('Organization is required.');
      return billingRepository.createAiTokenCheckoutIntent(
        organizationId,
        packId,
      );
    },
  });
}

export function useCreateDirectInviteLinkMutation(organizationId?: string) {
  return useMutation({
    mutationFn: () => {
      if (!organizationId) throw new Error('Organization is required.');
      return billingRepository.createDirectInviteLink(organizationId);
    },
  });
}
