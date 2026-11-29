import { apiClient } from '@/shared/api';
import { API_BASE_URL } from '@/shared/constant/api-constant';
import { authStore } from '@/shared/store';
import type {
  AiActionProposal,
  AiConversationDetail,
  AiConversationSummary,
  AiDelegationMode,
  AiStreamEvent,
  AiTeacherDelegationPolicy,
  AiTurnResponse,
  UiContext,
  UiNavigationView,
} from '../../domain/ai.types';

export class AiQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiQuotaError';
  }
}

export const teacherAiApi = {
  getEntitlements: (orgId: string) =>
    apiClient
      .get<{
        planTier: string;
        canAccessAiFeatures: boolean;
        canUseOrchestration: boolean;
        aiTokensRemaining: number;
        monthlyAiTokenLimit: number;
        maxAiModelTier: string;
      }>(`/organizations/${orgId}/ai/entitlements`)
      .then((r) => r.data),

  getNavigationCatalog: (orgId: string) =>
    apiClient
      .get<{ views: UiNavigationView[] }>(`/organizations/${orgId}/ai/navigation-catalog`)
      .then((r) => r.data.views),

  listConversations: (orgId: string, limit = 20, offset = 0) =>
    apiClient
      .get<{ items: AiConversationSummary[]; total: number }>(
        `/organizations/${orgId}/ai/conversations`,
        { params: { limit, offset } },
      )
      .then((r) => r.data),

  createConversation: (orgId: string, title?: string) =>
    apiClient
      .post<AiConversationSummary>(`/organizations/${orgId}/ai/conversations`, { title })
      .then((r) => r.data),

  getConversation: (orgId: string, conversationId: string) =>
    apiClient
      .get<AiConversationDetail>(
        `/organizations/${orgId}/ai/conversations/${conversationId}`,
      )
      .then((r) => r.data),

  deleteConversation: (orgId: string, conversationId: string) =>
    apiClient
      .delete(`/organizations/${orgId}/ai/conversations/${conversationId}`)
      .then(() => undefined),

  sendMessage: (
    orgId: string,
    conversationId: string,
    body: { message: string; uiContext?: UiContext; metadata?: Record<string, unknown> },
  ) =>
    apiClient
      .post<AiTurnResponse>(
        `/organizations/${orgId}/ai/conversations/${conversationId}/messages`,
        body,
      )
      .then((r) => r.data),

  sendVoiceTurn: (
    orgId: string,
    conversationId: string,
    body: {
      audioBase64: string;
      audioMimeType?: string;
      filename?: string;
      synthesizeAudio?: boolean;
      uiContext?: UiContext;
    },
  ) =>
    apiClient
      .post<AiTurnResponse>(
        `/organizations/${orgId}/ai/conversations/${conversationId}/voice`,
        body,
      )
      .then((r) => r.data),

  async streamMessage(
    orgId: string,
    conversationId: string,
    body: {
      message: string;
      uiContext?: UiContext;
      metadata?: Record<string, unknown>;
      retryMessageId?: string;
    },
    onEvent: (event: AiStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const token = authStore.getState().accessToken;
    const url = new URL(
      `/organizations/${orgId}/ai/conversations/${conversationId}/messages/stream`,
      API_BASE_URL,
    );

    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
      signal,
    });

    if (response.status === 402 || response.status === 429) {
      const text = await response.text().catch(() => '');
      throw new AiQuotaError(
        text || 'Your organization has reached its AI usage quota.',
      );
    }

    if (!response.ok || !response.body) {
      const text = await response.text().catch(() => '');
      throw new Error(text || `AI stream failed (${response.status})`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? '';

      for (const frame of frames) {
        if (!frame.trim()) continue;
        let eventName: AiStreamEvent['event'] = 'delta';
        const dataLines: string[] = [];

        for (const line of frame.split(/\r?\n/)) {
          if (line.startsWith('event:')) {
            const parsed = line.slice(6).trim();
            if (parsed) eventName = parsed as AiStreamEvent['event'];
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }

        const rawData = dataLines.join('\n');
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
  },

  listProposals: (orgId: string, status?: string, conversationId?: string) =>
    apiClient
      .get<{ items: AiActionProposal[]; total: number }>(
        `/organizations/${orgId}/ai/actions/proposals`,
        { params: { status, conversationId } },
      )
      .then((r) => r.data),

  approveProposal: (orgId: string, proposalId: string) =>
    apiClient
      .post<AiActionProposal>(
        `/organizations/${orgId}/ai/actions/${proposalId}/approve`,
      )
      .then((r) => r.data),

  rejectProposal: (orgId: string, proposalId: string, reason?: string) =>
    apiClient
      .post<AiActionProposal>(
        `/organizations/${orgId}/ai/actions/${proposalId}/reject`,
        { reason },
      )
      .then((r) => r.data),

  listDelegationPolicies: (orgId: string) =>
    apiClient
      .get<AiTeacherDelegationPolicy[]>(
        `/organizations/${orgId}/ai/delegation-policies`,
      )
      .then((r) => r.data),

  upsertDelegationPolicy: (
    orgId: string,
    category: string,
    mode: AiDelegationMode,
    constraints?: Record<string, unknown>,
  ) =>
    apiClient
      .put<AiTeacherDelegationPolicy>(
        `/organizations/${orgId}/ai/delegation-policies/${category}`,
        { mode, constraints },
      )
      .then((r) => r.data),
};
