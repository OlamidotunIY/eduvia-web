import {
  WsEventHandler,
  WsEventType,
  type BoardGraphSliderUpdatedPayload,
  type BoardObjectDeletedPayload,
  type BoardObjectUpsertedPayload,
} from '@/shared/api/websocket';
import { boardRealtimeService } from '../services/board-realtime.service';

class BoardObjectUpsertedHandler extends WsEventHandler<BoardObjectUpsertedPayload> {
  readonly eventType = WsEventType.BOARD_OBJECT_UPSERTED;

  handle(payload: BoardObjectUpsertedPayload): void {
    if (!payload?.boardId || !payload?.object) return;
    boardRealtimeService.notifyObjectUpserted(payload.boardId, payload.object);
  }
}

class BoardObjectDeletedHandler extends WsEventHandler<BoardObjectDeletedPayload> {
  readonly eventType = WsEventType.BOARD_OBJECT_DELETED;

  handle(payload: BoardObjectDeletedPayload): void {
    if (!payload?.boardId || !payload?.objectId) return;
    boardRealtimeService.notifyObjectDeleted(payload.boardId, payload.objectId);
  }
}

class BoardGraphSliderUpdatedHandler extends WsEventHandler<BoardGraphSliderUpdatedPayload> {
  readonly eventType = WsEventType.BOARD_GRAPH_SLIDER_UPDATED;

  handle(payload: BoardGraphSliderUpdatedPayload): void {
    if (
      !payload?.boardId ||
      !payload?.objectId ||
      !payload?.param ||
      typeof payload.value !== 'number'
    ) {
      return;
    }
    boardRealtimeService.notifyGraphSliderUpdated(
      payload.boardId,
      payload.objectId,
      payload.param,
      payload.value,
    );
  }
}

export const boardObjectUpsertedHandler = new BoardObjectUpsertedHandler();
export const boardObjectDeletedHandler = new BoardObjectDeletedHandler();
export const boardGraphSliderUpdatedHandler = new BoardGraphSliderUpdatedHandler();
