import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateTuitionCheckoutIntentPayload } from '@/shared/domain';
import { billingRepository } from '../../infrastructure';

export function useCreateTuitionCheckoutIntentMutation() {
  return useMutation({
    mutationFn: (payload: CreateTuitionCheckoutIntentPayload) =>
      billingRepository.createTuitionCheckoutIntent(payload),
  });
}

export function usePauseParentSubscriptionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (subscriptionId: string) =>
      billingRepository.pauseParentSubscription(subscriptionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'parent-subscriptions'],
      });
    },
  });
}

export function useResumeParentSubscriptionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (subscriptionId: string) =>
      billingRepository.resumeParentSubscription(subscriptionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'parent-subscriptions'],
      });
    },
  });
}

export function useCancelParentSubscriptionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      subscriptionId,
      reason,
    }: {
      subscriptionId: string;
      reason?: string;
    }) => billingRepository.cancelParentSubscription(subscriptionId, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'parent-subscriptions'],
      });
    },
  });
}
