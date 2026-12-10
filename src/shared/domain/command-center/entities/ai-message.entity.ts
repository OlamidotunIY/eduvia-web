import type {
  AiAttachmentDto,
  AiContextAttachmentDto,
  SendTeacherAiMessageRequestDto,
} from "@/shared/api/generated";
import type { AiActionProposal } from "./ai-action-proposal.entity";

export type CommandMode = "discuss" | "orchestrate";

export type ContextAttachment = AiContextAttachmentDto;

export type AiEffortLevel = NonNullable<SendTeacherAiMessageRequestDto["effort"]>;

export interface OrchestrationStep {
  id: string;
  title: string;
  detail: string;
  module: string;
  status: "pending" | "running" | "completed" | "paused";
  durationLabel?: string;
}

export interface OrchestrationArtifact {
  id: string;
  label: string;
  targetRoute: string;
  meta: string;
}

export interface OrchestrationPlan {
  id: string;
  goal: string;
  summary: string;
  state: "awaiting_approval" | "running" | "paused" | "completed" | "stopped";
  steps: OrchestrationStep[];
  artifacts?: OrchestrationArtifact[];
}

export interface ToolStepProgress {
  id: string;
  toolName: string;
  status: "running" | "succeeded" | "failed" | "proposed" | "skipped";
  summary?: string;
  output?: string;
  errorText?: string;
}

export type AiTimelineBlock =
  | { id: string; kind: "text"; content: string }
  | { id: string; kind: "tool"; step: ToolStepProgress };

export interface AiCitation {
  url?: string;
  title: string;
  description?: string;
  sourceType?: string;
}

export interface AiInterruptItem {
  interruptId: string;
  toolName: string;
  arguments: Record<string, unknown>;
  humanSummary: string;
  riskLevel?: string | null;
  allowedDecisions: Array<"approve" | "edit" | "reject">;
  decisionStatus: "pending" | "submitting" | "approved" | "rejected";
}

export interface AiTurnUsage {
  inputTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
  contextTokens?: number;
  contextLimit?: number;
}

export interface AiDeepLinkAction {
  type: "navigate" | "open_drawer" | "highlight" | string;
  viewId?: string;
  route?: string;
  label: string;
  description?: string;
  params?: Record<string, string>;
}

export interface AiMessageMetadata {
  uiActions?: AiDeepLinkAction[];
  proposals?: AiActionProposal[];
  citations?: AiCitation[];
  toolsUsed?: string[];
  usage?: AiTurnUsage;
  audioBase64?: string;
  audioMimeType?: string;
  transcript?: string;
  [key: string]: unknown;
}

export interface AiMessageProps {
  id: string;
  conversationId: string;
  role: "user" | "teacher" | "assistant" | "system" | "tool";
  content: string;
  mode?: CommandMode;
  inputMode?: "text" | "voice";
  metadata?: AiMessageMetadata | null;
  createdAt: string;
  contexts?: ContextAttachment[];
  attachments?: AiAttachmentDto[];
  orchestration?: OrchestrationPlan;
  spokenNote?: string;
  statusLabel?: string;
  reasoning?: string;
  activeTools?: string[];
  toolSteps?: ToolStepProgress[];
  timeline?: AiTimelineBlock[];
  interrupts?: AiInterruptItem[];
  citations?: AiCitation[];
  usage?: AiTurnUsage;
  isStreaming?: boolean;
  sendError?: string;
}

export class AiMessage {
  readonly id: string;
  readonly conversationId: string;
  readonly role: "user" | "teacher" | "assistant" | "system" | "tool";
  readonly content: string;
  readonly mode: CommandMode;
  readonly inputMode?: "text" | "voice";
  readonly metadata?: AiMessageMetadata | null;
  readonly createdAt: string;
  readonly contexts: ContextAttachment[];
  readonly attachments: AiAttachmentDto[];
  readonly orchestration?: OrchestrationPlan;
  readonly spokenNote?: string;
  readonly statusLabel?: string;
  readonly reasoning?: string;
  readonly activeTools: string[];
  readonly toolSteps: ToolStepProgress[];
  readonly timeline: AiTimelineBlock[];
  readonly interrupts: AiInterruptItem[];
  readonly citations: AiCitation[];
  readonly usage?: AiTurnUsage;
  readonly isStreaming: boolean;
  readonly sendError?: string;

  constructor(props: AiMessageProps) {
    this.id = props.id;
    this.conversationId = props.conversationId;
    this.role = props.role;
    this.content = props.content;
    this.mode = props.mode ?? "discuss";
    this.inputMode = props.inputMode;
    this.metadata = props.metadata ?? null;
    this.createdAt = props.createdAt;
    this.contexts = props.contexts ?? [];
    this.attachments = props.attachments ?? [];
    this.orchestration = props.orchestration;
    this.spokenNote = props.spokenNote;
    this.statusLabel = props.statusLabel;
    this.reasoning = props.reasoning;
    this.activeTools = props.activeTools ?? [];
    this.toolSteps = props.toolSteps ?? [];
    this.timeline = props.timeline ?? [];
    this.interrupts = props.interrupts ?? [];
    this.citations = props.citations ?? props.metadata?.citations ?? [];
    this.usage = props.usage ?? props.metadata?.usage;
    this.isStreaming = Boolean(props.isStreaming);
    this.sendError = props.sendError;
  }

  isUser(): boolean {
    return this.role === "user" || this.role === "teacher";
  }

  isAssistant(): boolean {
    return !this.isUser();
  }

  hasToolSteps(): boolean {
    return this.toolSteps.length > 0;
  }

  hasCitations(): boolean {
    return this.citations.length > 0;
  }

  get pendingInterrupts(): AiInterruptItem[] {
    return this.interrupts.filter(
      (i) => i.decisionStatus === "pending" || i.decisionStatus === "submitting",
    );
  }

  get resolvedInterrupts(): AiInterruptItem[] {
    return this.interrupts.filter(
      (i) => i.decisionStatus === "approved" || i.decisionStatus === "rejected",
    );
  }

  get uiActions(): AiDeepLinkAction[] {
    return this.metadata?.uiActions ?? [];
  }

  get audioBase64(): string | undefined {
    return this.metadata?.audioBase64;
  }

  get audioMimeType(): string {
    return this.metadata?.audioMimeType ?? "audio/mp3";
  }

  formattedTime(): string {
    return new Date(this.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  withPatch(patch: Partial<AiMessageProps>): AiMessage {
    return new AiMessage({
      id: this.id,
      conversationId: this.conversationId,
      role: this.role,
      content: this.content,
      mode: this.mode,
      inputMode: this.inputMode,
      metadata: this.metadata,
      createdAt: this.createdAt,
      contexts: this.contexts,
      attachments: this.attachments,
      orchestration: this.orchestration,
      spokenNote: this.spokenNote,
      statusLabel: this.statusLabel,
      reasoning: this.reasoning,
      activeTools: this.activeTools,
      toolSteps: this.toolSteps,
      timeline: this.timeline,
      interrupts: this.interrupts,
      citations: this.citations,
      usage: this.usage,
      isStreaming: this.isStreaming,
      sendError: this.sendError,
      ...patch,
    });
  }
}
