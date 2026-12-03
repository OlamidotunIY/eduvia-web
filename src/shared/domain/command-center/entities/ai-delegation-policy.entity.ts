import type { UpsertAiDelegationPolicyRequestDto } from "@/shared/api/generated";

export type AiDelegationMode = UpsertAiDelegationPolicyRequestDto["mode"];

export interface AiDelegationPolicyProps {
  id: string;
  category: string;
  mode: AiDelegationMode;
  constraints?: Record<string, unknown> | null;
  updatedAt: string;
}

export class AiDelegationPolicy {
  readonly id: string;
  readonly category: string;
  readonly mode: AiDelegationMode;
  readonly constraints?: Record<string, unknown> | null;
  readonly updatedAt: string;

  constructor(props: AiDelegationPolicyProps) {
    this.id = props.id;
    this.category = props.category;
    this.mode = props.mode;
    this.constraints = props.constraints ?? null;
    this.updatedAt = props.updatedAt;
  }

  modeLabel(): string {
    switch (this.mode) {
      case "pre_authorized":
        return "Pre-authorized";
      case "restricted_autonomous":
        return "Autonomous";
      default:
        return "Always ask";
    }
  }
}
