import type {
  AiAttachmentDto,
  CreateAiConversationRequestDto,
  RejectAiProposalRequestDto,
  ResumeTeacherAiTurnRequestDto,
  SendTeacherAiMessageRequestDto,
  SendTeacherVoiceTurnRequestDto,
  UpsertAiDelegationPolicyRequestDto,
} from "@/shared/api/generated";
import {
  AiActionProposal,
  AiConversation,
  AiDelegationPolicy,
  AiEntitlements,
  AiMessage,
  type AiCitation,
  type AiConversationListResult,
  type AiDelegationMode,
  type AiMessageMetadata,
  type AiProposalListResult,
  type AiStreamEvent,
  type AiTurnUsage,
  type ContextAttachment,
  type ICommandCenterRepository,
  type ToolStepProgress,
} from "@/shared/domain";
import type { OrgAiQuotaSummary } from "@/shared/store";
import { commandCenterApi } from "../rest/command-center.api";

export class CommandCenterRepository implements ICommandCenterRepository {
  async getEntitlements(orgId: string): Promise<AiEntitlements> {
    const raw = await commandCenterApi.getEntitlements(orgId);
    return this.toEntitlements(raw);
  }

  async getOrgAiQuota(orgId: string): Promise<OrgAiQuotaSummary> {
    const raw = await commandCenterApi.getOrgAiQuota(orgId);
    return this.toOrgAiQuota(orgId, raw);
  }

  async listConversations(
    orgId: string,
    limit = 20,
    offset = 0,
  ): Promise<AiConversationListResult> {
    const res = await commandCenterApi.listConversations(orgId, limit, offset);
    const items = (res.items ?? []).map((item) => this.toConversation(item));
    return {
      items,
      total: Number(res.total ?? items.length),
    };
  }

  async createConversation(
    orgId: string,
    input?: CreateAiConversationRequestDto,
  ): Promise<AiConversation> {
    const raw = await commandCenterApi.createConversation(orgId, input);
    return this.toConversation(raw);
  }

  async getConversation(
    orgId: string,
    conversationId: string,
  ): Promise<AiConversation> {
    const raw = await commandCenterApi.getConversation(orgId, conversationId);
    return this.toConversation(raw);
  }

  async archiveConversation(
    orgId: string,
    conversationId: string,
  ): Promise<void> {
    await commandCenterApi.archiveConversation(orgId, conversationId);
  }

  async sendMessage(
    orgId: string,
    conversationId: string,
    input: SendTeacherAiMessageRequestDto,
  ): Promise<unknown> {
    return commandCenterApi.sendMessage(orgId, conversationId, input);
  }

  async sendVoiceTurn(
    orgId: string,
    conversationId: string,
    input: SendTeacherVoiceTurnRequestDto,
  ): Promise<unknown> {
    return commandCenterApi.sendVoiceTurn(orgId, conversationId, input);
  }

  async streamMessage(
    orgId: string,
    conversationId: string,
    input: SendTeacherAiMessageRequestDto,
    onEvent: (event: AiStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    await commandCenterApi.streamMessage(
      orgId,
      conversationId,
      input,
      onEvent,
      signal,
    );
  }

  async streamResumeTurn(
    orgId: string,
    conversationId: string,
    input: ResumeTeacherAiTurnRequestDto,
    onEvent: (event: AiStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    await commandCenterApi.streamResumeTurn(
      orgId,
      conversationId,
      input,
      onEvent,
      signal,
    );
  }

  async listProposals(
    orgId: string,
    status?: string,
    conversationId?: string,
  ): Promise<AiProposalListResult> {
    const res = await commandCenterApi.listProposals(
      orgId,
      status,
      conversationId,
    );
    const items = (res.items ?? []).map((item) => this.toProposal(item));
    return {
      items,
      total: Number(res.total ?? items.length),
    };
  }

  async approveProposal(
    orgId: string,
    proposalId: string,
  ): Promise<AiActionProposal> {
    const raw = await commandCenterApi.approveProposal(orgId, proposalId);
    return this.toProposal(raw);
  }

  async rejectProposal(
    orgId: string,
    proposalId: string,
    input?: RejectAiProposalRequestDto,
  ): Promise<AiActionProposal> {
    const raw = await commandCenterApi.rejectProposal(orgId, proposalId, input);
    return this.toProposal(raw);
  }

  async listDelegationPolicies(orgId: string): Promise<AiDelegationPolicy[]> {
    const list = await commandCenterApi.listDelegationPolicies(orgId);
    return (Array.isArray(list) ? list : []).map((item) =>
      this.toDelegationPolicy(item),
    );
  }

  async upsertDelegationPolicy(
    orgId: string,
    category: string,
    input: UpsertAiDelegationPolicyRequestDto,
  ): Promise<AiDelegationPolicy> {
    const raw = await commandCenterApi.upsertDelegationPolicy(
      orgId,
      category,
      input,
    );
    return this.toDelegationPolicy(raw);
  }

  private toRecord(raw: unknown): Record<string, unknown> {
    return raw && typeof raw === "object"
      ? (raw as Record<string, unknown>)
      : {};
  }

  private toEntitlements(raw: unknown): AiEntitlements {
    if (raw instanceof AiEntitlements) return raw;
    const data = this.toRecord(raw);
    return new AiEntitlements({
      planTier: String(data.planTier ?? "free"),
      canAccessAiFeatures: Boolean(data.canAccessAiFeatures ?? true),
      canUseOrchestration: Boolean(data.canUseOrchestration ?? false),
      aiTokensRemaining: Number(data.aiTokensRemaining ?? 0),
      monthlyAiTokenLimit: Number(data.monthlyAiTokenLimit ?? 0),
      maxAiModelTier: String(data.maxAiModelTier ?? "low"),
    });
  }

  private toOrgAiQuota(orgId: string, raw: unknown): OrgAiQuotaSummary {
    const data = this.toRecord(raw);
    const entitlements = this.toRecord(data.entitlements);
    return {
      orgId,
      planTier:
        typeof data.planTier === "string" ? data.planTier : undefined,
      maxAiModelTier:
        typeof data.maxAiModelTier === "string"
          ? data.maxAiModelTier
          : typeof entitlements.maxAiModelTier === "string"
            ? entitlements.maxAiModelTier
            : undefined,
      monthlyLimit: Number(data.monthlyLimit ?? 0),
      monthlyUsed: Number(data.monthlyUsed ?? 0),
      purchasedBalance: Number(data.purchasedBalance ?? 0),
      tokensRemaining: Number(data.tokensRemaining ?? 0),
    };
  }

  private toProposal(raw: unknown): AiActionProposal {
    if (raw instanceof AiActionProposal) return raw;
    const data = this.toRecord(raw);
    return new AiActionProposal({
      id: String(data.id ?? ""),
      conversationId: String(data.conversationId ?? ""),
      toolName: String(data.toolName ?? ""),
      category: String(data.category ?? ""),
      riskLevel: String(data.riskLevel ?? "low"),
      status: String(data.status ?? "pending"),
      humanSummary: String(data.humanSummary ?? ""),
      arguments: this.toRecord(data.arguments),
      expiresAt: String(data.expiresAt ?? new Date().toISOString()),
      createdAt: String(data.createdAt ?? new Date().toISOString()),
    });
  }

  private toMessage(raw: unknown): AiMessage {
    if (raw instanceof AiMessage) return raw;
    const data = this.toRecord(raw);
    const metadata =
      data.metadata && typeof data.metadata === "object"
        ? (data.metadata as AiMessageMetadata)
        : null;
    const rawRole = String(data.role ?? "assistant");
    const role: AiMessage["role"] =
      rawRole === "user" ||
      rawRole === "teacher" ||
      rawRole === "assistant" ||
      rawRole === "system" ||
      rawRole === "tool"
        ? rawRole
        : "assistant";
    const citations = this.toCitations(metadata?.citations);
    const usage = this.toUsage(metadata?.usage);
    const toolSteps = this.toToolSteps(
      metadata?.toolExecutionsSummary ?? metadata?.tool_executions_summary,
    );

    const contexts = Array.isArray(metadata?.contexts)
      ? (metadata.contexts as ContextAttachment[]).filter(
          (c) =>
            c &&
            typeof c === "object" &&
            typeof c.id === "string" &&
            typeof c.label === "string" &&
            typeof c.category === "string",
        )
      : [];
    const attachments = Array.isArray(metadata?.attachments)
      ? (metadata.attachments as AiAttachmentDto[]).filter(
          (a) => a && typeof a === "object" && typeof a.name === "string",
        )
      : [];

    return new AiMessage({
      id: String(data.id ?? ""),
      conversationId: String(data.conversationId ?? ""),
      role,
      content: String(data.content ?? ""),
      inputMode:
        data.inputMode === "voice" || data.inputMode === "text"
          ? data.inputMode
          : undefined,
      metadata,
      contexts,
      attachments,
      citations,
      usage,
      toolSteps,
      createdAt: String(data.createdAt ?? new Date().toISOString()),
    });
  }

  private toCitations(raw: unknown): AiCitation[] {
    if (!Array.isArray(raw)) return [];
    const results: AiCitation[] = [];
    for (const item of raw) {
      const rec = this.toRecord(item);
      const url =
        typeof rec.url === "string"
          ? rec.url
          : typeof rec.source_uri === "string"
            ? rec.source_uri
            : undefined;
      const title =
        typeof rec.title === "string" && rec.title.trim()
          ? rec.title.trim()
          : url ?? "";
      if (!title) continue;
      results.push({
        url,
        title,
        description:
          typeof rec.description === "string"
            ? rec.description
            : typeof rec.excerpt === "string"
              ? rec.excerpt
              : undefined,
        sourceType:
          typeof rec.source_type === "string"
            ? rec.source_type
            : typeof rec.sourceType === "string"
              ? rec.sourceType
              : undefined,
      });
    }
    return results;
  }

  private toUsage(raw: unknown): AiTurnUsage | undefined {
    if (!raw || typeof raw !== "object") return undefined;
    const rec = this.toRecord(raw);
    const inputTokens =
      typeof rec.input_tokens === "number"
        ? rec.input_tokens
        : typeof rec.inputTokens === "number"
          ? rec.inputTokens
          : typeof rec.prompt_tokens === "number"
            ? rec.prompt_tokens
            : undefined;
    const outputTokens =
      typeof rec.output_tokens === "number"
        ? rec.output_tokens
        : typeof rec.outputTokens === "number"
          ? rec.outputTokens
          : typeof rec.completion_tokens === "number"
            ? rec.completion_tokens
            : undefined;
    const reasoningTokens =
      typeof rec.reasoning_tokens === "number"
        ? rec.reasoning_tokens
        : typeof rec.reasoningTokens === "number"
          ? rec.reasoningTokens
          : undefined;
    const totalTokens =
      typeof rec.total_tokens === "number"
        ? rec.total_tokens
        : typeof rec.totalTokens === "number"
          ? rec.totalTokens
          : undefined;
    const contextLimit =
      typeof rec.context_limit === "number"
        ? rec.context_limit
        : typeof rec.contextLimit === "number"
          ? rec.contextLimit
          : undefined;
    if (
      inputTokens === undefined &&
      outputTokens === undefined &&
      reasoningTokens === undefined &&
      totalTokens === undefined &&
      contextLimit === undefined
    ) {
      return undefined;
    }
    return {
      inputTokens,
      outputTokens,
      reasoningTokens,
      totalTokens,
      contextLimit,
    };
  }

  private toToolSteps(raw: unknown): ToolStepProgress[] {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((item, idx): ToolStepProgress | null => {
        const rec = this.toRecord(item);
        const toolName =
          typeof rec.tool_name === "string"
            ? rec.tool_name
            : typeof rec.toolName === "string"
              ? rec.toolName
              : null;
        if (!toolName) return null;
        const rawStatus = String(rec.status ?? "succeeded");
        const status: ToolStepProgress["status"] =
          rawStatus === "running"
            ? "running"
            : rawStatus === "proposed"
              ? "proposed"
              : rawStatus === "duplicate_skipped" || rawStatus === "skipped"
                ? "skipped"
                : rawStatus === "error" ||
                    rawStatus === "denied" ||
                    rawStatus === "failed"
                  ? "failed"
                  : "succeeded";
        return {
          id: String(rec.execution_id ?? rec.executionId ?? `${toolName}-${idx}`),
          toolName,
          status,
          summary: typeof rec.summary === "string" ? rec.summary : undefined,
        };
      })
      .filter((s): s is ToolStepProgress => s !== null);
  }

  private toConversation(raw: unknown): AiConversation {
    if (raw instanceof AiConversation) return raw;
    const data = this.toRecord(raw);
    const messages = Array.isArray(data.messages)
      ? data.messages.map((m) => this.toMessage(m))
      : [];
    const pendingProposals = Array.isArray(data.pendingProposals)
      ? data.pendingProposals.map((p) => this.toProposal(p))
      : [];
    const title = typeof data.title === "string" ? data.title : null;
    return new AiConversation({
      id: String(data.id ?? ""),
      organizationId: String(data.organizationId ?? ""),
      teacherId: String(data.teacherId ?? ""),
      title,
      status: String(data.status ?? "active"),
      preview: title ?? "New conversation",
      messages,
      pendingProposals,
      createdAt: String(data.createdAt ?? new Date().toISOString()),
      updatedAt: String(data.updatedAt ?? new Date().toISOString()),
    });
  }

  private toDelegationPolicy(raw: unknown): AiDelegationPolicy {
    if (raw instanceof AiDelegationPolicy) return raw;
    const data = this.toRecord(raw);
    const rawMode = String(data.mode ?? "always_ask");
    const mode: AiDelegationMode =
      rawMode === "pre_authorized" || rawMode === "restricted_autonomous"
        ? rawMode
        : "always_ask";
    return new AiDelegationPolicy({
      id: String(data.id ?? ""),
      category: String(data.category ?? ""),
      mode,
      constraints:
        data.constraints && typeof data.constraints === "object"
          ? (data.constraints as Record<string, unknown>)
          : null,
      updatedAt: String(data.updatedAt ?? new Date().toISOString()),
    });
  }
}

export const commandCenterRepository = new CommandCenterRepository();
