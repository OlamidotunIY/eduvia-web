import type {
  CreateAiConversationRequestDto,
  RejectAiProposalRequestDto,
  ResumeTeacherAiTurnRequestDto,
  SendTeacherAiMessageRequestDto,
  SendTeacherVoiceTurnRequestDto,
  UpsertAiDelegationPolicyRequestDto,
} from "@/shared/api/generated";
import type { OrgAiQuotaSummary } from "@/shared/store";
import type {
  AiActionProposal,
  AiConversation,
  AiDelegationPolicy,
  AiEntitlements,
} from "../entities";

export interface AiStreamEvent {
  event:
    | "user_message"
    | "status"
    | "reasoning"
    | "delta"
    | "tool"
    | "interrupt"
    | "proposal"
    | "ui_action"
    | "done"
    | "error";
  data: Record<string, unknown>;
}

export interface AiConversationListResult {
  items: AiConversation[];
  total: number;
}

export interface AiProposalListResult {
  items: AiActionProposal[];
  total: number;
}

export interface ICommandCenterRepository {
  getEntitlements(orgId: string): Promise<AiEntitlements>;
  getOrgAiQuota(orgId: string): Promise<OrgAiQuotaSummary>;
  listConversations(
    orgId: string,
    limit?: number,
    offset?: number,
  ): Promise<AiConversationListResult>;
  createConversation(
    orgId: string,
    input?: CreateAiConversationRequestDto,
  ): Promise<AiConversation>;
  getConversation(orgId: string, conversationId: string): Promise<AiConversation>;
  archiveConversation(orgId: string, conversationId: string): Promise<void>;
  sendMessage(
    orgId: string,
    conversationId: string,
    input: SendTeacherAiMessageRequestDto,
  ): Promise<unknown>;
  sendVoiceTurn(
    orgId: string,
    conversationId: string,
    input: SendTeacherVoiceTurnRequestDto,
  ): Promise<unknown>;
  streamMessage(
    orgId: string,
    conversationId: string,
    input: SendTeacherAiMessageRequestDto,
    onEvent: (event: AiStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void>;
  streamResumeTurn(
    orgId: string,
    conversationId: string,
    input: ResumeTeacherAiTurnRequestDto,
    onEvent: (event: AiStreamEvent) => void,
    signal?: AbortSignal,
  ): Promise<void>;
  listProposals(
    orgId: string,
    status?: string,
    conversationId?: string,
  ): Promise<AiProposalListResult>;
  approveProposal(orgId: string, proposalId: string): Promise<AiActionProposal>;
  rejectProposal(
    orgId: string,
    proposalId: string,
    input?: RejectAiProposalRequestDto,
  ): Promise<AiActionProposal>;
  listDelegationPolicies(orgId: string): Promise<AiDelegationPolicy[]>;
  upsertDelegationPolicy(
    orgId: string,
    category: string,
    input: UpsertAiDelegationPolicyRequestDto,
  ): Promise<AiDelegationPolicy>;
}
