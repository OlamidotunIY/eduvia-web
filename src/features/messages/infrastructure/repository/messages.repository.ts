import {
  Conversation,
  type ConversationType,
  type IMessagesRepository,
  Message,
  type MessageAttachment,
  type MessageDeliveryStatus,
  type MessageReaction,
  type OrganizationMemberRecord,
} from "@/shared/domain";
import { sessionStore } from "@/shared/store";
import type {
  ConversationDetailDto,
  ConversationSummaryDto,
  CreateConversationDto,
  MessageDto,
  SendMessageDto,
} from "@/shared/api/generated";
import { messagesApi } from "../rest/messages.api";

export class MessagesRepository implements IMessagesRepository {
  async listConversations(
    orgId?: string,
    currentUserId?: string,
    membersMap?: Map<string, OrganizationMemberRecord>,
  ): Promise<Conversation[]> {
    const dtos = await messagesApi.listConversations(orgId);
    return dtos.map((dto) => this.mapBackendSummaryToDomain(dto, currentUserId, membersMap));
  }

  async getConversationDetail(
    id: string,
    currentUserId?: string,
    membersMap?: Map<string, OrganizationMemberRecord>,
  ): Promise<{ conversation: Conversation; messages: Message[] }> {
    const dto: ConversationDetailDto = await messagesApi.getConversationDetail(id);
    const conversation = this.mapBackendSummaryToDomain(dto, currentUserId, membersMap);
    const messages = (dto.messages ?? []).map((m: MessageDto) =>
      this.mapBackendMessageToDomain(m, currentUserId, membersMap),
    );
    conversation.messages = messages;
    if (messages.length > 0) {
      const last = messages[messages.length - 1];
      conversation.lastMessage = last.content;
      conversation.lastMessageTime = last.createdAt;
    }
    return { conversation, messages };
  }

  async sendMessage(
    conversationId: string,
    payload: SendMessageDto,
  ): Promise<unknown> {
    return messagesApi.sendMessage(conversationId, payload);
  }

  async createConversation(
    payload: CreateConversationDto,
  ): Promise<{ id: string; conversationId?: string }> {
    return messagesApi.createConversation(payload);
  }

  async toggleMessageReaction(
    conversationId: string,
    messageId: string,
    emoji: string,
  ): Promise<{ reactions: Record<string, string[]> }> {
    return messagesApi.toggleMessageReaction(conversationId, messageId, emoji);
  }

  private formatTimestamp(isoString?: string | null): string {
    if (!isoString) return "";
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "";

    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    if (isYesterday) {
      return "Yesterday";
    }

    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: "short" });
    }

    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  }

  private mapBackendMessageToDomain(
    dto: MessageDto,
    currentUserId?: string,
    membersMap?: Map<string, OrganizationMemberRecord>,
  ): Message {
    const member = membersMap?.get(dto.senderId);
    const currentUser = sessionStore.getState().currentUser?.user;
    const isMine = currentUserId ? dto.senderId === currentUserId : false;

    let senderName = "Participant";
    let senderAvatar: string | undefined = undefined;

    if (isMine) {
      const ownFullName = currentUser
        ? `${currentUser.firstName ?? ""} ${currentUser.lastName ?? ""}`.trim()
        : "";
      const memberFullName = member?.user
        ? `${member.user.firstName ?? ""} ${member.user.lastName ?? ""}`.trim()
        : "";
      senderName =
        ownFullName || memberFullName || currentUser?.email || member?.user?.email || "You";
      senderAvatar = member?.user?.image ?? currentUser?.image ?? undefined;
    } else if (member?.user) {
      const fullName = `${member.user.firstName ?? ""} ${member.user.lastName ?? ""}`.trim();
      senderName = fullName || member.user.email || "Participant";
      senderAvatar = member.user.image ?? undefined;
    }

    const rawAttachments = (
      dto as MessageDto & { attachments?: MessageAttachment[] }
    ).attachments;
    const attachments: MessageAttachment[] | undefined =
      rawAttachments && rawAttachments.length > 0
        ? rawAttachments
        : dto.attachmentUrl
          ? [
              {
                id: `att-${dto.id}`,
                name: dto.attachmentUrl.split("/").pop() ?? "Attachment",
                size: "",
                mimeType: "application/octet-stream",
                url: dto.attachmentUrl,
              },
            ]
          : undefined;

    const rawReactions = (
      dto as MessageDto & { reactions?: Record<string, string[]> }
    ).reactions;
    const reactions: MessageReaction[] = rawReactions
      ? Object.entries(rawReactions)
          .filter(([, users]) => Array.isArray(users) && users.length > 0)
          .map(([emoji, users]) => ({
            emoji,
            count: users.length,
            users,
            hasReacted: currentUserId ? users.includes(currentUserId) : false,
          }))
      : [];

    const status: MessageDeliveryStatus =
      dto.status === "read" || dto.readAt
        ? "read"
        : dto.status === "delivered" || dto.deliveredAt
          ? "delivered"
          : "sent";

    return new Message({
      id: dto.id,
      senderId: dto.senderId,
      senderName,
      senderAvatar,
      content: dto.content,
      createdAt: this.formatTimestamp(dto.sentAt),
      isMine,
      status,
      attachments,
      reactions,
    });
  }

  private mapBackendSummaryToDomain(
    dto: ConversationSummaryDto,
    currentUserId?: string,
    membersMap?: Map<string, OrganizationMemberRecord>,
  ): Conversation {
    const isGroup =
      dto.participants.length > 2 ||
      dto.type === "group" ||
      dto.type === "classroom_group";
    const convType: ConversationType = isGroup ? "group" : "direct";

    const otherParticipantId = dto.participants.find((p) => p !== currentUserId);
    const otherMember = otherParticipantId ? membersMap?.get(otherParticipantId) : undefined;

    let displayName = dto.subject ?? "Conversation";
    let subtitle: string | undefined = undefined;
    let avatar: string | undefined = undefined;

    if (otherMember?.user && convType === "direct") {
      const fullName = `${otherMember.user.firstName ?? ""} ${otherMember.user.lastName ?? ""}`.trim();
      displayName = dto.subject || fullName || otherMember.user.email;
      subtitle = otherMember.role ?? "Member";
      avatar = otherMember.user.image ?? undefined;
    } else if (!dto.subject && otherParticipantId) {
      displayName = `Chat (${otherParticipantId.slice(0, 6)}...)`;
    }

    return new Conversation({
      id: dto.id,
      type: convType,
      backendType: dto.type,
      classroomId: dto.classroomId ?? null,
      name: displayName,
      subtitle,
      avatar,
      iconColor: isGroup ? "emerald" : undefined,
      iconType: isGroup ? "users" : undefined,
      lastMessage: dto.lastMessage ?? undefined,
      lastMessageTime: this.formatTimestamp(dto.lastMessageAt ?? dto.updatedAt),
      unreadCount: dto.unreadCount ?? 0,
      messages: [],
    });
  }
}

export const messagesRepository = new MessagesRepository();
