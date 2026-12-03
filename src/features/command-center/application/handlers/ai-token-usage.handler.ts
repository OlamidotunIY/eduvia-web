import {
  WsEventHandler,
  WsEventType,
  type AiTokenUsageUpdatedPayload,
} from "@/shared/api/websocket";
import { aiQuotaStore } from "@/shared/store";

/** Updates the active organization's remaining AI token balance when a usage event arrives. */
class AiTokenUsageHandler extends WsEventHandler<AiTokenUsageUpdatedPayload> {
  readonly eventType = WsEventType.AI_TOKEN_USAGE_UPDATED;

  handle(payload: AiTokenUsageUpdatedPayload): void {
    if (!payload?.orgId) return;
    aiQuotaStore.getState().updateUsage(payload.orgId, {
      monthlyLimit: payload.monthlyLimit,
      monthlyUsed: payload.monthlyUsed,
      purchasedBalance: payload.purchasedBalance,
      tokensRemaining: payload.tokensRemaining,
    });
  }
}

export const aiTokenUsageHandler = new AiTokenUsageHandler();
