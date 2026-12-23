import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/shared/api";
import { parentInvitationsApi } from "../infrastructure/parent-invitations.api";
import type { CreateParentInvitationInput } from "../domain/parent-invitation.types";

export const parentInvitationsQueryKey = (
  orgId: string,
  filters?: { status?: string; classroomId?: string },
) => ["orgs", orgId, "parent-invitations", filters ?? {}] as const;

export const publicParentInvitationQueryKey = (token: string) =>
  ["public", "parent-invitation", token] as const;

export interface OrgTuitionPlanOption {
  id: string;
  name: string;
  priceAmount: number;
  currency: string;
  billingInterval: "monthly" | "quarterly" | "annually";
  lessonsPerWeek: number;
  lessonsPerInterval: number;
  defaultFormat: string;
  isActive: boolean;
}

export function useOrgParentsQuery(orgId: string | undefined) {
  return useQuery({
    queryKey: ["orgs", orgId ?? "", "parents"],
    queryFn: () => parentInvitationsApi.listOrgParents(orgId!),
    enabled: Boolean(orgId),
  });
}

export function useOrgTuitionPlansQuery(orgId: string | undefined) {
  return useQuery({
    queryKey: ["orgs", orgId ?? "", "subscription-plans"],
    queryFn: async (): Promise<OrgTuitionPlanOption[]> => {
      const res = await apiClient.get<OrgTuitionPlanOption[]>(
        `/orgs/${orgId}/subscription-plans`,
      );
      return Array.isArray(res.data)
        ? res.data.filter((p) => p.isActive !== false)
        : [];
    },
    enabled: Boolean(orgId),
  });
}

export function useOrgParentInvitationsQuery(
  orgId: string | undefined,
  filters?: { status?: string; classroomId?: string },
) {
  return useQuery({
    queryKey: parentInvitationsQueryKey(orgId ?? "", filters),
    queryFn: () => parentInvitationsApi.listOrgInvitations(orgId!, filters),
    enabled: Boolean(orgId),
  });
}

export function useCreateParentInvitationMutation(orgId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateParentInvitationInput) =>
      parentInvitationsApi.createInvitation(orgId!, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["orgs", orgId ?? "", "parent-invitations"],
      });
    },
  });
}

export function useResendParentInvitationMutation(orgId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      parentInvitationsApi.resendInvitation(orgId!, invitationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["orgs", orgId ?? "", "parent-invitations"],
      });
    },
  });
}

export function useRevokeParentInvitationMutation(orgId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      parentInvitationsApi.revokeInvitation(orgId!, invitationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["orgs", orgId ?? "", "parent-invitations"],
      });
    },
  });
}

export function usePublicParentInvitationQuery(token: string | undefined) {
  return useQuery({
    queryKey: publicParentInvitationQueryKey(token ?? ""),
    queryFn: () => parentInvitationsApi.getPublicPreview(token!),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useParentInvitationCheckoutIntentMutation(token: string) {
  return useMutation({
    mutationFn: (studentId: string) =>
      parentInvitationsApi.createCheckoutIntent(token, studentId),
  });
}

export function useCompleteParentInvitationMutation(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { studentId: string; paymentIntentId?: string }) =>
      parentInvitationsApi.completeInvitation(token, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["parent", "children"] });
      void queryClient.invalidateQueries({
        queryKey: ["parent", "subscriptions"],
      });
      void queryClient.invalidateQueries({
        queryKey: publicParentInvitationQueryKey(token),
      });
    },
  });
}

export function useDeclineParentInvitationMutation(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => parentInvitationsApi.declineInvitation(token),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: publicParentInvitationQueryKey(token),
      });
    },
  });
}
