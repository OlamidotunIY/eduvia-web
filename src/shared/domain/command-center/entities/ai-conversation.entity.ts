import type { AiActionProposal } from "./ai-action-proposal.entity";
import type { AiMessage, CommandMode, ContextAttachment } from "./ai-message.entity";

export interface AiConversationProps {
  id: string;
  organizationId: string;
  teacherId: string;
  title: string | null;
  status: string;
  kind?: CommandMode;
  preview?: string;
  isRunning?: boolean;
  pinned?: boolean;
  contexts?: ContextAttachment[];
  messages?: AiMessage[];
  pendingProposals?: AiActionProposal[];
  createdAt: string;
  updatedAt: string;
}

export class AiConversation {
  readonly id: string;
  readonly organizationId: string;
  readonly teacherId: string;
  readonly title: string | null;
  readonly status: string;
  readonly kind: CommandMode;
  readonly preview: string;
  readonly isRunning: boolean;
  readonly pinned: boolean;
  readonly contexts: ContextAttachment[];
  readonly messages: AiMessage[];
  readonly pendingProposals: AiActionProposal[];
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(props: AiConversationProps) {
    this.id = props.id;
    this.organizationId = props.organizationId;
    this.teacherId = props.teacherId;
    this.title = props.title;
    this.status = props.status;
    this.kind = props.kind ?? "discuss";
    this.preview = props.preview ?? props.title ?? "New conversation";
    this.isRunning = Boolean(props.isRunning);
    this.pinned = Boolean(props.pinned);
    this.contexts = props.contexts ?? [];
    this.messages = props.messages ?? [];
    this.pendingProposals = props.pendingProposals ?? [];
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  get displayTitle(): string {
    return this.title?.trim() || "New conversation";
  }

  get shortSessionLabel(): string {
    return this.title?.trim() || `Session ${this.id.slice(0, 8)}`;
  }

  isOrchestrateMode(): boolean {
    return this.kind === "orchestrate";
  }

  relativeUpdatedAt(nowMs = Date.now()): string {
    const parsed = new Date(this.updatedAt).getTime();
    if (Number.isNaN(parsed)) return this.updatedAt;
    const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
    if (diffSec < 60) return `${diffSec}s`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h`;
    return `${Math.floor(diffHr / 24)}d`;
  }

  withPatch(patch: Partial<AiConversationProps>): AiConversation {
    return new AiConversation({
      id: this.id,
      organizationId: this.organizationId,
      teacherId: this.teacherId,
      title: this.title,
      status: this.status,
      kind: this.kind,
      preview: this.preview,
      isRunning: this.isRunning,
      pinned: this.pinned,
      contexts: this.contexts,
      messages: this.messages,
      pendingProposals: this.pendingProposals,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      ...patch,
    });
  }
}
