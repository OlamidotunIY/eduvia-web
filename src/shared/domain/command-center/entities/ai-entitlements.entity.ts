export interface AiEntitlementsProps {
  planTier: string;
  canAccessAiFeatures: boolean;
  canUseOrchestration: boolean;
  aiTokensRemaining: number;
  monthlyAiTokenLimit: number;
  maxAiModelTier: string;
}

export class AiEntitlements {
  readonly planTier: string;
  readonly canAccessAiFeatures: boolean;
  readonly canUseOrchestration: boolean;
  readonly aiTokensRemaining: number;
  readonly monthlyAiTokenLimit: number;
  readonly maxAiModelTier: string;

  constructor(props: AiEntitlementsProps) {
    this.planTier = props.planTier;
    this.canAccessAiFeatures = props.canAccessAiFeatures;
    this.canUseOrchestration = props.canUseOrchestration;
    this.aiTokensRemaining = props.aiTokensRemaining;
    this.monthlyAiTokenLimit = props.monthlyAiTokenLimit;
    this.maxAiModelTier = props.maxAiModelTier;
  }

  hasRemainingTokens(): boolean {
    return this.aiTokensRemaining > 0;
  }
}
