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

  listCustomOffers: async (params: {
    orgId?: string;
    conversationId?: string;
  }): Promise<CustomOfferDto[]> => {
    const response = await apiClient.get<CustomOfferDto[]>("/custom-offers", {
      params,
    });
    return response.data;
  },

  createCustomOffer: async (payload: {
    orgId: string;
    conversationId?: string;
    parentUserId: string;
    classroomId: string;
    studentIds?: string[];
    title: string;
    description?: string;
    priceAmount: number;
    currency: string;
    billingInterval: string;
    lessonsPerWeek?: number;
    isWaived?: boolean;
  }): Promise<CustomOfferDto> => {
    const response = await apiClient.post<CustomOfferDto>("/custom-offers", payload);
    return response.data;
  },

  acceptCustomOffer: async (id: string, studentIds?: string[]): Promise<CustomOfferDto> => {
    const response = await apiClient.post<CustomOfferDto>(
      `/custom-offers/${id}/accept`,
      { studentIds },
    );
    return response.data;
  },

  declineCustomOffer: async (id: string): Promise<CustomOfferDto> => {
    const response = await apiClient.post<CustomOfferDto>(
      `/custom-offers/${id}/decline`,
    );
    return response.data;
  },

  cancelCustomOffer: async (id: string): Promise<CustomOfferDto> => {
    const response = await apiClient.post<CustomOfferDto>(
      `/custom-offers/${id}/cancel`,
    );
    return response.data;
  },
};

export interface CustomOfferDto {
  id: string;
  orgId: string;
  conversationId: string | null;
  messageId: string | null;
  createdByUserId: string;
  parentUserId: string;
  classroomId: string;
  classroomName?: string | null;
  studentIds: string[];
  title: string;
  description: string | null;
  priceAmount: number;
  currency: string;
  billingInterval: string;
  lessonsPerWeek: number;
  isWaived: boolean;
  status: "pending" | "accepted" | "declined" | "expired" | "cancelled";
  expiresAt: string | null;
  respondedAt: string | null;
  createdAt: string;
}
