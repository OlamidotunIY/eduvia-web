import { apiClient } from "@/shared/api";
import type {
  ConversationDetailDto,
  ConversationSummaryDto,
  CreateConversationDto,
  SendMessageDto,
} from "@/shared/api/generated";

export interface ConversationContactDto {
  id: string;
  userId?: string;
  classroomId?: string;
  name: string;
  role: string;
  group: string;
  type: "direct" | "group";
  conversationType: string;
  avatar?: string;
}

export const messagesApi = {
  listConversations: async (orgId?: string): Promise<ConversationSummaryDto[]> => {
    const response = await apiClient.get<ConversationSummaryDto[]>("/conversations", {
      params: orgId ? { orgId } : undefined,
    });
    return response.data;
  },

  listContacts: async (orgId?: string): Promise<ConversationContactDto[]> => {
    const response = await apiClient.get<ConversationContactDto[]>(
      "/conversations/contacts",
      { params: orgId ? { orgId } : undefined },
    );
    return response.data;
  },

  getConversationDetail: async (id: string): Promise<ConversationDetailDto> => {
    const response = await apiClient.get<ConversationDetailDto>(`/conversations/${id}`);
    return response.data;
  },

  sendMessage: async (
    conversationId: string,
    payload: SendMessageDto,
  ): Promise<unknown> => {
    const response = await apiClient.post(
      `/conversations/${conversationId}/messages`,
      payload,
    );
    return response.data;
  },

  createConversation: async (
    payload: CreateConversationDto,
  ): Promise<{ id: string; conversationId?: string }> => {
    const response = await apiClient.post<{ id: string; conversationId?: string }>(
      "/conversations",
      payload,
    );
    return response.data;
  },

  toggleMessageReaction: async (
    conversationId: string,
    messageId: string,
    emoji: string,
  ): Promise<{ reactions: Record<string, string[]> }> => {
    const response = await apiClient.post<{ reactions: Record<string, string[]> }>(
      `/conversations/${conversationId}/messages/${messageId}/reactions`,
      { emoji },
    );
    return response.data;
  },

  markRead: async (conversationId: string): Promise<{ updatedIds: string[] }> => {
    const response = await apiClient.post<{ updatedIds: string[] }>(
      `/conversations/${conversationId}/read`,
    );
    return response.data;
  },
};
