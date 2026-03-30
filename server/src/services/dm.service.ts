import type { DMConversationInfo } from "@gamenite/shared/src/dm.types.ts";
import type { MessageInfo } from "@gamenite/shared";
import { getMessagesById, createMessage } from "./message.service.ts";
import { populateSafeUserInfo } from "./user.service.ts";
import type { UserWithId } from "../types.ts";
import type { RecordId } from "../models.ts";
import { DMRepo } from "../repository.ts";

const dmLocks = new Map<string, Promise<unknown>>();
async function withDMLock<T>(convId: string, fn: () => Promise<T>): Promise<T> {
  const prev = dmLocks.get(convId) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  dmLocks.set(convId, next);
  try {
    return await next;
  } finally {
    if (dmLocks.get(convId) === next) {
      dmLocks.delete(convId);
    }
  }
}

/**
 * Expand a stored DM conversation into client-facing info
 */
async function populateDMConversationInfo(conversationId: RecordId): Promise<DMConversationInfo> {
  const record = await DMRepo.get(conversationId);
  return {
    conversationId,
    participants: await Promise.all(record.participants.map(populateSafeUserInfo)),
    messages: await getMessagesById(record.messages),
    createdAt: new Date(record.createdAt),
    lastMessageAt: new Date(record.lastMessageAt),
  };
}

/**
 * Find an existing conversation between two users, or create a new one.
 *
 * @param user - The authenticated user opening the conversation
 * @param targetUsername - The username of the other participant
 * @returns the conversation info
 */
export async function createDM(user: UserWithId): Promise<DMConversationInfo> {
  const now = new Date().toISOString();
  const conversationId = await DMRepo.add({
    participants: [user.userId],
    messages: [],
    createdAt: now,
    lastMessageAt: now,
  });
  return populateDMConversationInfo(conversationId);
}
/**
 * Add a participant to the DM
 * @param conversationId the ID of the conversation
 * @param user the user adding the participant
 * @param newParticipantId the ID of the participant
 * @returns the conversation info
 */
export async function addParticipantToDM(
  conversationId: string,
  user: UserWithId,
  newParticipantId: string,
): Promise<DMConversationInfo> {
  return withDMLock(conversationId, async () => {
    const record = await DMRepo.find(conversationId);
    if (!record) {
      throw new Error(`user ${user.username} tried to add to invalid conversation`);
    }
    if (!record.participants.includes(user.userId)) {
      throw new Error(`user ${user.username} tried to add to conversation they're not in`);
    }
    if (record.participants.includes(newParticipantId)) {
      throw new Error(`user ${user.username} tried to add someone already in the conversation`);
    }

    await DMRepo.set(conversationId, {
      ...record,
      participants: [...record.participants, newParticipantId],
    });

    return populateDMConversationInfo(conversationId);
  });
}

/**
 * Open an existing conversation by ID.
 *
 * @param conversationId - The conversation ID
 * @param user - The authenticated user
 * @returns the conversation info, or null if not found
 */
export async function getDMById(
  conversationId: string,
  user: UserWithId,
): Promise<DMConversationInfo | null> {
  const record = await DMRepo.find(conversationId);
  if (!record) return null;
  if (!record.participants.includes(user.userId)) return null;
  return populateDMConversationInfo(conversationId);
}

/**
 * Get all conversations for a user.
 *
 * @param user - The authenticated user
 * @returns list of conversations, sorted by most recent message
 */
export async function getDMsForUser(user: UserWithId): Promise<DMConversationInfo[]> {
  const allKeys = await DMRepo.getAllKeys();
  const userConversations: DMConversationInfo[] = [];

  for (const key of allKeys) {
    const record = await DMRepo.get(key);
    if (record.participants.includes(user.userId)) {
      userConversations.push(await populateDMConversationInfo(key));
    }
  }

  return userConversations.sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime());
}

/**
 * Add a message to a DM conversation.
 * Wrapped in a per-conversation lock to prevent race conditions.
 *
 * @param conversationId - The conversation ID
 * @param user - The authenticated user sending the message
 * @param text - The message text
 * @returns the new message info
 */
export async function addMessageToDM(
  conversationId: string,
  user: UserWithId,
  text: string,
): Promise<MessageInfo> {
  return withDMLock(conversationId, async () => {
    const record = await DMRepo.find(conversationId);
    if (!record) throw new Error(`user ${user.username} sent to invalid conversation`);
    if (!record.participants.includes(user.userId)) {
      throw new Error(`user ${user.username} sent to conversation they're not in`);
    }

    const now = new Date();
    const message = await createMessage(user, text, now);

    await DMRepo.set(conversationId, {
      ...record,
      messages: [...record.messages, message.messageId],
      lastMessageAt: now.toISOString(),
    });

    return message;
  });
}

/**
 * Remove a user from a DM conversation. The conversation stays
 * for remaining participants.
 *
 * @param conversationId - The conversation to leave
 * @param user - The authenticated user leaving
 * @returns the updated conversation info, or null if the user was the last participant
 * @throws if the conversation doesn't exist or user isn't a participant
 */
export async function leaveDM(
  conversationId: string,
  user: UserWithId,
): Promise<DMConversationInfo | null> {
  return withDMLock(conversationId, async () => {
    const record = await DMRepo.find(conversationId);
    if (!record) {
      throw new Error(`user ${user.username} tried to leave invalid conversation`);
    }
    if (!record.participants.includes(user.userId)) {
      throw new Error(`user ${user.username} tried to leave conversation they're not in`);
    }
    const remaining = record.participants.filter((id) => id !== user.userId);
    if (remaining.length === 0) {
      await DMRepo.delete(conversationId);
      return null;
    }
    await DMRepo.set(conversationId, {
      ...record,
      participants: remaining,
    });
    return populateDMConversationInfo(conversationId);
  });
}
