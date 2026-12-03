export interface AiActionProposalProps {
  id: string;
  conversationId: string;
  toolName: string;
  category: string;
  riskLevel: "low" | "medium" | "high" | string;
  status: "pending" | "approved" | "rejected" | "expired" | "executed" | string;
  humanSummary: string;
  arguments: Record<string, unknown>;
  expiresAt: string;
  createdAt: string;
}

export class AiActionProposal {
  readonly id: string;
  readonly conversationId: string;
  readonly toolName: string;
  readonly category: string;
  readonly riskLevel: "low" | "medium" | "high" | string;
  readonly status: "pending" | "approved" | "rejected" | "expired" | "executed" | string;
  readonly humanSummary: string;
  readonly arguments: Record<string, unknown>;
  readonly expiresAt: string;
  readonly createdAt: string;

  constructor(props: AiActionProposalProps) {
    this.id = props.id;
    this.conversationId = props.conversationId;
    this.toolName = props.toolName;
    this.category = props.category;
    this.riskLevel = props.riskLevel;
    this.status = props.status;
    this.humanSummary = props.humanSummary;
    this.arguments = props.arguments ?? {};
    this.expiresAt = props.expiresAt;
    this.createdAt = props.createdAt;
  }

  isPending(): boolean {
    return this.status === "pending";
  }

  countdownLabel(nowMs = Date.now()): string {
    if (!this.isPending()) return this.status;
    const diffMs = new Date(this.expiresAt).getTime() - nowMs;
    if (Number.isNaN(diffMs) || diffMs <= 0) return "Expired";
    const totalSec = Math.floor(diffMs / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, "0")}`;
  }

  riskBadgeLabel(): string {
    return `${this.riskLevel} risk`;
  }
}
