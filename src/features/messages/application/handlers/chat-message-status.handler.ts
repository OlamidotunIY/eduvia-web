import { queryClient } from "@/shared/api";
import {
  WsEventHandler,
  WsEventType,
  type ChatMessageStatusPayload,
} from "@/shared/api/websocket";
import { MESSAGES_DETAIL_QUERY_KEY } from "../queries/use-conversation-detail.query";

/** Refreshes message delivery/read status in real time when recipients view messages. */
class ChatMessageStatusHandler extends WsEventHandler<ChatMessageStatusPayload> {
  readonly eventType = WsEventType.CHAT_MESSAGE_STATUS;

  handle(payload: ChatMessageStatusPayload): void {
    if (payload?.conversationId) {
      void queryClient.invalidateQueries({
        queryKey: [MESSAGES_DETAIL_QUERY_KEY, payload.conversationId],
      });
    }
  }
}

export const chatMessageStatusHandler = new ChatMessageStatusHandler();
