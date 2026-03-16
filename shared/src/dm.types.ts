import { type SafeUserInfo } from "./user.types.ts";
import { type MessageInfo } from "./message.types.ts";

/**
 * Represents a DM for storing in the database
 * - `conversationId`: database key
 * - `messages`: the ordered list of messages in the chat
 * - `participants`: the participants in the DM
 */
export interface DatabaseDMConversation {
  conversationID: string;
  messages: string[];
  participants: string[];
  createdAt: Date;
  lastMessageAt: Date;
}

/**
 * Represents a DM for use in the client
 * - `conversationId`: database key
 * - `messages`: the ordered list of messages in the chat
 * - `participants`: the participants in the DM
 */
export interface DMConversationInfo {
  conversationID: string;
  messages: MessageInfo[];
  participants: SafeUserInfo[];
  createdAt: Date;
  lastMessageAt: Date;
}

export interface DMOpenPayload {
    conversationId: string | null;
    user: SafeUserInfo;
}

export interface DMSendMessagePayload {
    conversationId: string;
    text: string;
}

export interface DMMarkReadPayload {
    conversationId: string;
}

export interface DMNewMessagePayload {
    conversationId: string;
    text: string;
}

export interface DMListPayload {
    conversations: DMConversationInfo;
}
