import type {
  BoardCanvasStroke,
  BoardSurfaceStyle,
  WhiteboardObject,
} from '@/shared/domain'

export const WsEventType = {
  // User namespace (/user)
  USER_ACTIVE_ORGANIZATION_CHANGED: 'user:active_organization_changed',
  AI_TOKEN_USAGE_UPDATED: 'ai:token_usage_updated',

  // AI Dictation namespace (/ai-dictation)
  AI_DICTATE_STARTED: 'ai:dictate:started',
  AI_DICTATE_UPDATE: 'ai:dictate:update',
  AI_DICTATE_ERROR: 'ai:dictate:error',

  // Registration namespace (/registration)
  REGISTRATION_READY: 'registration:ready',

  // Notifications namespace (/notifications)
  NOTIFICATION_NEW: 'notification:new',
  NOTIFICATION_COUNT: 'notification:count',
  NOTIFICATION_MARKED_READ: 'notification:marked_read',

  // Chat / Messages namespace (/chat)
  CHAT_NEW_MESSAGE: 'chat:new_message',
  CHAT_DIRECT_MESSAGE: 'chat:direct_message',
  CHAT_USER_TYPING: 'chat:user_typing',
  CHAT_MESSAGE_REACTION: 'chat:message_reaction',
  CHAT_MESSAGE_STATUS: 'chat:message_status',

  // Lesson namespace (/lesson)
  LESSON_STATUS_CHANGED: 'lesson:status_changed',
  LESSON_MEET_LINK_READY: 'lesson:meet_link_ready',
  LESSON_PARTICIPANT_JOINED: 'lesson:participant_joined',
  LESSON_PARTICIPANT_LEFT: 'lesson:participant_left',

  // Board namespace (/board)
  BOARD_MODE_CHANGED: 'board:mode_changed',
  BOARD_LOCK_CHANGED: 'board:lock_changed',
  BOARD_SECTION_ADDED: 'board:section_added',
  BOARD_SECTION_UPDATED: 'board:section_updated',
  BOARD_SECTION_REMOVED: 'board:section_removed',
  BOARD_STROKE_DRAWN: 'board:stroke_drawn',
  BOARD_CANVAS_REPLACED: 'board:canvas_replaced',
  BOARD_CANVAS_CLEARED: 'board:canvas_cleared',
  BOARD_SURFACE_CHANGED: 'board:surface_changed',
  BOARD_OBJECT_UPSERTED: 'board:object_upserted',
  BOARD_OBJECT_DELETED: 'board:object_deleted',
  BOARD_GRAPH_SLIDER_UPDATED: 'board:graph_slider_updated',
  BOARD_USER_JOINED: 'board:user_joined',
  BOARD_USER_LEFT: 'board:user_left',
  CURSOR_MOVED: 'cursor:moved',
} as const

export type WsEventType = (typeof WsEventType)[keyof typeof WsEventType]

export function isWsEventType(value: string): value is WsEventType {
  return Object.values(WsEventType).includes(value as WsEventType)
}

export interface ActiveOrganizationChangedPayload {
  organizationId: string
}

export interface AiTokenUsageUpdatedPayload {
  orgId: string
  monthlyLimit: number
  monthlyUsed: number
  purchasedBalance: number
  tokensRemaining: number
}

export interface AiDictateStartedPayload {
  sessionId: string
}

export interface AiDictateUpdatePayload {
  sessionId: string
  transcript: string
  segmentText: string
  rawSegment: string
  isFinal: boolean
}

export interface AiDictateErrorPayload {
  sessionId: string | null
  message: string
}

export interface RegistrationReadyPayload {
  registrationRequestId: string
}

export interface NotificationNewPayload {
  id: string
  recipientId?: string
  type: string
  title: string
  body: string
  channel?: string
  data?: Record<string, unknown>
  createdAt?: string
}

export interface NotificationCountPayload {
  unreadCount: number
}

export interface NotificationMarkedReadPayload {
  notificationId?: string
  readAt: string
}

export interface BoardObjectUpsertedPayload {
  boardId: string
  userId?: string
  object: WhiteboardObject
  timestamp: number
}

export interface BoardObjectDeletedPayload {
  boardId: string
  userId?: string
  objectId: string
  timestamp: number
}

export interface BoardGraphSliderUpdatedPayload {
  boardId: string
  userId?: string
  objectId: string
  param: string
  value: number
  timestamp: number
}

export interface ChatNewMessagePayload {
  id?: string
  messageId?: string
  conversationId: string
  senderId?: string
  content?: string
  text?: string
  attachmentUrl?: string | null
  sentAt?: string
}

export interface ChatDirectMessagePayload {
  id?: string
  messageId?: string
  conversationId?: string
  senderId?: string
  content?: string
  text?: string
  attachmentUrl?: string | null
  sentAt?: string
}

export interface ChatUserTypingPayload {
  conversationId: string
  userId: string
  isTyping: boolean
}

export interface ChatMessageReactionPayload {
  conversationId: string
  messageId: string
  reactions: Record<string, string[]>
}

export interface ChatMessageStatusPayload {
  conversationId: string
  messageIds: string[]
  status: 'delivered' | 'read'
  updatedAt: string
}

export interface LessonStatusChangedPayload {
  lessonId: string
  status: string
  updatedAt: string
}

export interface LessonMeetLinkReadyPayload {
  lessonId: string
  meetLink: string
}

export interface LessonParticipantPayload {
  lessonId: string
  userId: string
  joinedAt?: string
  leftAt?: string
}

export interface BoardModeChangedPayload {
  boardId: string
  mode: string
  updatedAt: string
}

export interface BoardLockChangedPayload {
  boardId: string
  isLocked: boolean
  updatedAt: string
}

export interface BoardSectionChangedPayload {
  boardId: string
  section: unknown
}

export interface BoardSectionRemovedPayload {
  boardId: string
  sectionId: string
}

export interface BoardStrokeDrawnPayload {
  boardId: string
  userId?: string
  stroke?: BoardCanvasStroke
  timestamp?: number
}

export interface BoardCanvasReplacedPayload {
  boardId: string
  userId?: string
  strokes?: BoardCanvasStroke[]
  timestamp?: number
}

export interface BoardCanvasClearedPayload {
  boardId: string
  userId?: string
  timestamp?: number
}

export interface BoardSurfaceChangedPayload {
  boardId: string
  userId?: string
  surfaceStyle?: BoardSurfaceStyle
  timestamp?: number
}

export interface BoardUserPresencePayload {
  boardId: string
  userId: string
  userType?: string
  joinedAt?: string
  leftAt?: string
}

export interface CursorMovedPayload {
  userId: string
  x: number
  y: number
  timestamp: number
}
