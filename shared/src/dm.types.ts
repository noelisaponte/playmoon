import { type SafeUserInfo } from "./user.types.ts";
import { type MessageInfo } from "./message.types.ts";

/**
 * Represents a DM conversation as stored in the database.
 * - `conversationID`: database key
 * - `messages`: ordered list of message IDs referencing Message records
 * - `participants`: ordered list of user IDs referencing User records
 * - `createdAt`: when the conversation was created
 * - `lastMessageAt`: when the most recent message was sent
 */
export interface DatabaseDMConversation {
  conversationId: string;
  messages: string[];
  participants: { userId: string; status: "pending" | "accepted" }[];
  createdAt: Date;
  lastMessageAt: Date;
}

/**
 * Represents a DM conversation as exposed to the client,
 * with fully populated participant and message objects.
 * - `conversationId`: database key
 * - `messages`: ordered list of messages in the conversation
 * - `participants`: the users in this conversation
 * - `createdAt`: when the conversation was created
 * - `lastMessageAt`: when the most recent message was sent
 */
export interface DMConversationInfo {
  conversationId: string;
  messages: MessageInfo[];
  participants: DMParticipantInfo[];
  createdAt: Date;
  lastMessageAt: Date;
}

/**
 * Represents a participant in a DM conversation with their acceptance status.
 * - `user`: the participant's user info
 * - `status`: "accepted" if they've accepted the conversation,
 * "pending" if they haven't responded yet
 */
export interface DMParticipantInfo {
  user: SafeUserInfo;
  status: "pending" | "accepted";
}

/**
 * Payload for opening an existing conversation or finding/creating
 * one with a target user.
 * - `conversationId`: the ID of an existing conversation, or null for new
 * - `targetUsername`: the user to start a conversation with (used when conversationId is null)
 */
export interface DMOpenPayload {
  conversationId: string | null;
  targetUsername?: string;
}
/**
 * Payload for sending a message in a DM conversation.
 * - `conversationId`: the conversation to send the message in
 * - `text`: the message content
 */
export interface DMSendMessagePayload {
  conversationId: string;
  text: string;
}
/**
 * Server-to-client payload when a new message is sent in a conversation.
 * - `conversationId`: the conversation the message belongs to
 * - `message`: the full message object
 */
export interface DMNewMessagePayload {
  conversationId: string;
  message: MessageInfo;
}
/**
 * Payload for adding a user to an existing DM conversation.
 * - `conversationId`: the conversation to add the user to
 * - `username`: the username of the person being added
 */
export interface DMAddParticipantPayload {
  conversationId: string;
  username: string;
}
/**
 * Server-to-client payload containing the user's full list of conversations.
 * - `conversations`: all DM conversations the user is a participant in
 */
export interface DMListPayload {
  conversations: DMConversationInfo[];
}
