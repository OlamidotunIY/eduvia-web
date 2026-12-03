import { apiClient } from "@/shared/api";
import type {
  CreateAiConversationRequestDto,
  RejectAiProposalRequestDto,
  ResumeTeacherAiTurnRequestDto,
  SendTeacherAiMessageRequestDto,
  SendTeacherVoiceTurnRequestDto,
  UpsertAiDelegationPolicyRequestDto,
} from "@/shared/api/generated";
import { API_BASE_URL } from "@/shared/constant/api-constant";
import type { AiStreamEvent } from "@/shared/domain";
import { authStore } from "@/shared/store";

export class AiQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiQuotaError";
  }
}

async function consumeSsePost(
  path: string,
  body: unknown,
  onEvent: (event: AiStreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const token = authStore.getState().accessToken;
  const url = new URL(path, API_BASE_URL);

  const response = await fetch(url.toString(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    signal,
  });

  if (response.status === 402 || response.status === 429) {
    const text = await response.text().catch(() => "");
    throw new AiQuotaError(
      text || "Your organization has reached its AI usage quota.",
    );
  }

  if (!response.ok || !response.body) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `AI stream failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      if (!frame.trim()) continue;
      let eventName: AiStreamEvent["event"] = "delta";
      const dataLines: string[] = [];

      for (const line of frame.split(/\r?\n/)) {
        if (line.startsWith("event:")) {
          const parsed = line.slice(6).trim();
          if (parsed) eventName = parsed as AiStreamEvent["event"];
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }

      const rawData = dataLines.join("\n");
      if (!rawData) continue;
      try {
        onEvent({
          event: eventName,
          data: JSON.parse(rawData) as Record<string, unknown>,
        });
      } catch {
        onEvent({
          event: eventName,
          data: { text: rawData },
        });
      }
    }
  }
}

export const commandCenterApi = {
  getEntitlements: (orgId: string) =>
    apiClient
      .get<Record<string, unknown>>(`/organizations/${orgId}/ai/entitlements`)
      .then((r) => r.data),

  getOrgAiQuota: (orgId: string) =>
    apiClient
      .get<Record<string, unknown>>(`/orgs/${orgId}/billing/ai-quota`)
      .then((r) => r.data),

  listConversations: (orgId: string, limit = 20, offset = 0) =>
    apiClient
      .get<{ items?: unknown[]; total?: number }>(
        `/organizations/${orgId}/ai/conversations`,
        { params: { limit, offset } },
      )
      .then((r) => r.data),

  createConversation: (orgId: string, body?: CreateAiConversationRequestDto) =>
    apiClient
      .post<Record<string, unknown>>(
        `/organizations/${orgId}/ai/conversations`,
        body ?? {},
      )
      .then((r) => r.data),

  getConversation: (orgId: string, conversationId: string) =>
    apiClient
      .get<Record<string, unknown>>(
        `/organizations/${orgId}/ai/conversations/${conversationId}`,
      )
      .then((r) => r.data),

  archiveConversation: (orgId: string, conversationId: string) =>
    apiClient
      .delete(`/organizations/${orgId}/ai/conversations/${conversationId}`)
      .then(() => undefined),

  sendMessage: (
    orgId: string,
    conversationId: string,
    body: SendTeacherAiMessageRequestDto,
  ) =>
    apiClient
      .post<Record<string, unknown>>(
        `/organizations/${orgId}/ai/conversations/${conversationId}/messages`,
        body,
      )
      .then((r) => r.data),

  sendVoiceTurn: (
    orgId: string,
    conversationId: string,
    body: SendTeacherVoiceTurnRequestDto,
  ) =>
    apiClient
      .post<Record<string, unknown>>(
        `/organizations/${orgId}/ai/conversations/${conversationId}/voice`,
        body,
      )
      .then((r) => r.data),

  streamMessage: (
    orgId: string,
    conversationId: string,
    body: SendTeacherAiMessageRequestDto,
    onEvent: (event: AiStreamEvent) => void,
    signal?: AbortSignal,
  ) =>
    consumeSsePost(
      `/organizations/${orgId}/ai/conversations/${conversationId}/messages/stream`,
      body,
      onEvent,
      signal,
    ),

  streamResumeTurn: (
    orgId: string,
    conversationId: string,
    body: ResumeTeacherAiTurnRequestDto,
    onEvent: (event: AiStreamEvent) => void,
    signal?: AbortSignal,
  ) =>
    consumeSsePost(
      `/organizations/${orgId}/ai/conversations/${conversationId}/resume/stream`,
      body,
      onEvent,
      signal,
    ),

  listProposals: (orgId: string, status?: string, conversationId?: string) =>
    apiClient
      .get<{ items?: unknown[]; total?: number }>(
        `/organizations/${orgId}/ai/actions/proposals`,
        { params: { status, conversationId } },
      )
      .then((r) => r.data),

  approveProposal: (orgId: string, proposalId: string) =>
    apiClient
      .post<Record<string, unknown>>(
        `/organizations/${orgId}/ai/actions/${proposalId}/approve`,
      )
      .then((r) => r.data),

  rejectProposal: (
    orgId: string,
    proposalId: string,
    body?: RejectAiProposalRequestDto,
  ) =>
    apiClient
      .post<Record<string, unknown>>(
        `/organizations/${orgId}/ai/actions/${proposalId}/reject`,
        body ?? {},
      )
      .then((r) => r.data),

  listDelegationPolicies: (orgId: string) =>
    apiClient
      .get<unknown[]>(`/organizations/${orgId}/ai/delegation-policies`)
      .then((r) => r.data),

  upsertDelegationPolicy: (
    orgId: string,
    category: string,
    body: UpsertAiDelegationPolicyRequestDto,
  ) =>
    apiClient
      .put<Record<string, unknown>>(
        `/organizations/${orgId}/ai/delegation-policies/${category}`,
        body,
      )
      .then((r) => r.data),
};
