import { queryClient } from "@/shared/api";
import {
  WsEventHandler,
  WsEventType,
  type ChatMessageReactionPayload,
} from "@/shared/api/websocket";
import { MESSAGES_DETAIL_QUERY_KEY } from "../queries/use-conversation-detail.query";

/** Refreshes thread detail when a message reaction is toggled in real time. */
class ChatMessageReactionHandler extends WsEventHandler<ChatMessageReactionPayload> {
  readonly eventType = WsEventType.CHAT_MESSAGE_REACTION;

  handle(payload: ChatMessageReactionPayload): void {
    if (payload?.conversationId) {
      void queryClient.invalidateQueries({
        queryKey: [MESSAGES_DETAIL_QUERY_KEY, payload.conversationId],
      });
    }
  }
}

export const chatMessageReactionHandler = new ChatMessageReactionHandler();
