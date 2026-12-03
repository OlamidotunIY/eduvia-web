import type { AiActionProposal } from "./ai-action-proposal.entity";

export type CommandMode = "discuss" | "orchestrate";

export interface ContextAttachment {
  id: string;
  label: string;
  category: "classroom" | "curriculum" | "lesson" | "assessment" | "students";
}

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
  toolsUsed?: string[];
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
  orchestration?: OrchestrationPlan;
  spokenNote?: string;
  statusLabel?: string;
  activeTools?: string[];
  toolSteps?: ToolStepProgress[];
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
  readonly orchestration?: OrchestrationPlan;
  readonly spokenNote?: string;
  readonly statusLabel?: string;
  readonly activeTools: string[];
  readonly toolSteps: ToolStepProgress[];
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
    this.orchestration = props.orchestration;
    this.spokenNote = props.spokenNote;
    this.statusLabel = props.statusLabel;
    this.activeTools = props.activeTools ?? [];
    this.toolSteps = props.toolSteps ?? [];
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
      orchestration: this.orchestration,
      spokenNote: this.spokenNote,
      statusLabel: this.statusLabel,
      activeTools: this.activeTools,
      toolSteps: this.toolSteps,
      isStreaming: this.isStreaming,
      sendError: this.sendError,
      ...patch,
    });
  }
}
