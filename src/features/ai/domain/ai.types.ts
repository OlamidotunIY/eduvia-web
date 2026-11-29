export interface UiContext {
  currentViewId: string;
  currentRoute: string;
  activeEntityIds?: Record<string, string>;
  selectedBoardObjectIds?: string[];
}

export interface UiNavigationView {
  viewId: string;
  route: string;
  title: string;
  description?: string;
  requiredPermissions?: string[];
}

export interface AiConversationSummary {
  id: string;
  organizationId: string;
  teacherId: string;
  title: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiActionProposal {
  id: string;
  conversationId: string;
  toolName: string;
  category: string;
  riskLevel: 'low' | 'medium' | 'high' | string;
  status: 'pending' | 'approved' | 'rejected' | 'expired' | 'executed' | string;
  humanSummary: string;
  arguments: Record<string, unknown>;
  expiresAt: string;
  createdAt: string;
}

export interface AiDeepLinkAction {
  type: 'navigate' | 'open_drawer' | 'highlight' | string;
  viewId?: string;
  route?: string;
  label: string;
  description?: string;
  params?: Record<string, string>;
}

export interface AiMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'teacher' | 'assistant' | 'system' | 'tool';
  content: string;
  inputMode?: 'text' | 'voice';
  metadata?: {
    uiActions?: AiDeepLinkAction[];
    proposals?: AiActionProposal[];
    toolsUsed?: string[];
    audioBase64?: string;
    audioMimeType?: string;
    transcript?: string;
    [key: string]: unknown;
  } | null;
  createdAt: string;
}

export interface AiConversationDetail extends AiConversationSummary {
  messages: AiMessage[];
  pendingProposals?: AiActionProposal[];
}

export type AiDelegationMode =
  | 'always_ask'
  | 'pre_authorized'
  | 'restricted_autonomous';

export interface AiTeacherDelegationPolicy {
  id: string;
  category: string;
  mode: AiDelegationMode;
  constraints?: Record<string, unknown> | null;
  updatedAt: string;
}

export interface AiStreamEvent {
  event: 'user_message' | 'status' | 'delta' | 'tool' | 'proposal' | 'ui_action' | 'done' | 'error';
  data: Record<string, unknown>;
}

export interface AiTurnResponse {
  conversationId: string;
  message?: AiMessage;
  assistantMessage?: AiMessage;
  reply?: string;
  proposals?: AiActionProposal[];
  uiActions?: AiDeepLinkAction[];
  transcript?: string;
  audioBase64?: string;
  audioMimeType?: string;
}
