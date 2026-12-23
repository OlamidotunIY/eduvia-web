import { apiClient } from "@/shared/api";
import type {
  CompleteParentInvitationResponse,
  CreateParentInvitationInput,
  CreateParentInvitationResponse,
  OrgParentDirectoryItem,
  ParentInvitationCheckoutIntentResponse,
  ParentInvitationSummary,
  PublicParentInvitationPreview,
} from "../domain/parent-invitation.types";

export const parentInvitationsApi = {
  async listOrgParents(orgId: string): Promise<OrgParentDirectoryItem[]> {
    const res = await apiClient.get<OrgParentDirectoryItem[]>(
      `/orgs/${orgId}/parents`,
    );
    return Array.isArray(res.data) ? res.data : [];
  },

  async listOrgInvitations(
    orgId: string,
    params?: { status?: string; classroomId?: string },
  ): Promise<ParentInvitationSummary[]> {
    const res = await apiClient.get<ParentInvitationSummary[]>(
      `/orgs/${orgId}/parent-invitations`,
      { params },
    );
    return Array.isArray(res.data) ? res.data : [];
  },

  async createInvitation(
    orgId: string,
    input: CreateParentInvitationInput,
  ): Promise<CreateParentInvitationResponse> {
    const res = await apiClient.post<CreateParentInvitationResponse>(
      `/orgs/${orgId}/parent-invitations`,
      input,
    );
    return res.data;
  },

  async resendInvitation(
    orgId: string,
    invitationId: string,
  ): Promise<{ inviteUrl: string; expiresAt: string; emailSent: boolean }> {
    const res = await apiClient.post<{
      inviteUrl: string;
      expiresAt: string;
      emailSent: boolean;
    }>(`/orgs/${orgId}/parent-invitations/${invitationId}/resend`);
    return res.data;
  },

  async revokeInvitation(
    orgId: string,
    invitationId: string,
  ): Promise<{ id: string; status: "revoked" }> {
    const res = await apiClient.post<{ id: string; status: "revoked" }>(
      `/orgs/${orgId}/parent-invitations/${invitationId}/revoke`,
    );
    return res.data;
  },

  async getPublicPreview(token: string): Promise<PublicParentInvitationPreview> {
    const res = await apiClient.get<PublicParentInvitationPreview>(
      `/public/parent-invitations/${encodeURIComponent(token)}`,
    );
    return res.data;
  },

  async createCheckoutIntent(
    token: string,
    studentId: string,
  ): Promise<ParentInvitationCheckoutIntentResponse> {
    const res = await apiClient.post<ParentInvitationCheckoutIntentResponse>(
      `/parent-invitations/${encodeURIComponent(token)}/checkout-intent`,
      { studentId },
    );
    return res.data;
  },

  async completeInvitation(
    token: string,
    payload: { studentId: string; paymentIntentId?: string },
  ): Promise<CompleteParentInvitationResponse> {
    const res = await apiClient.post<CompleteParentInvitationResponse>(
      `/parent-invitations/${encodeURIComponent(token)}/complete`,
      payload,
    );
    return res.data;
  },

  async declineInvitation(token: string): Promise<{ id: string; status: "declined" }> {
    const res = await apiClient.post<{ id: string; status: "declined" }>(
      `/parent-invitations/${encodeURIComponent(token)}/decline`,
    );
    return res.data;
  },
};
