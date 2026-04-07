import type { DMConversationInfo, DMParticipantInfo } from "@gamenite/shared/src/dm.types.ts";
import type { MessageInfo } from "@gamenite/shared";
import { getMessagesById, createMessage } from "./message.service.ts";
import { populateSafeUserInfo } from "./user.service.ts";
import type { UserWithId } from "../types.ts";
import type { RecordId } from "../models.ts";
import { DMRepo } from "../repository.ts";
import { isFriend } from "./following.service.ts";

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
 * If the user hasn't accpeted, they don't get messages
 */
async function populateDMConversationInfo(
  conversationId: RecordId,
  requestingUserId?: string,
): Promise<DMConversationInfo> {
  const record = await DMRepo.get(conversationId);
  const participants: DMParticipantInfo[] = await Promise.all(
    record.participants.map(async (p) => ({
      user: await populateSafeUserInfo(p.userId),
      status: p.status,
    })),
  );
  const isPending = requestingUserId
    ? record.participants.some((p) => p.userId === requestingUserId && p.status === "pending")
    : false;
  const messages = isPending ? [] : await getMessagesById(record.messages);

  return {
    conversationId,
    participants,
    messages,
    createdAt: new Date(record.createdAt),
    lastMessageAt: new Date(record.lastMessageAt),
  };
}

/**
 * Create a new DM conversation with the creator as the only participant.
 * The creator is automatically accepted.
 *
 * @param user - The authenticated user creating the conversation
 * @returns the new conversation info
 */
export async function createDM(user: UserWithId): Promise<DMConversationInfo> {
  const now = new Date().toISOString();
  const conversationId = await DMRepo.add({
    participants: [{ userId: user.userId, status: "accepted" }],
    messages: [],
    createdAt: now,
    lastMessageAt: now,
  });
  return populateDMConversationInfo(conversationId, user.userId);
}

/**
 * Add a participant to the DM, and sets their status to pending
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
    const participant = record.participants.find((p) => p.userId === user.userId);
    if (!participant || participant.status !== "accepted") {
      throw new Error(`user ${user.username} tried to add to conversation they haven't accepted`);
    }
    if (record.participants.some((p) => p.userId === newParticipantId)) {
      throw new Error(`user ${user.username} tried to add someone already in the conversation`);
    }
    const areFriends = await isFriend(
      user.username,
      (await populateSafeUserInfo(newParticipantId)).username,
    );
    const status = areFriends ? "accepted" : "pending";
    await DMRepo.set(conversationId, {
      ...record,
      participants: [...record.participants, { userId: newParticipantId, status }],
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
  if (!record.participants.some((p) => p.userId === user.userId)) return null;
  return populateDMConversationInfo(conversationId);
}

/**
 * Get all conversations for a user, including pending and accepted conversations.
 *
 * @param user - The authenticated user
 * @returns list of conversations, sorted by most recent message
 */
export async function getDMsForUser(user: UserWithId): Promise<DMConversationInfo[]> {
  const allKeys = await DMRepo.getAllKeys();
  const userConversations: DMConversationInfo[] = [];
  for (const key of allKeys) {
    const record = await DMRepo.get(key);
    if (!record.participants.some((p) => p.userId === user.userId)) continue;
    if (record.participants.length <= 1) {
      await DMRepo.delete(key);
      continue;
    }
    userConversations.push(await populateDMConversationInfo(key, user.userId));
  }
  return userConversations.sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime());
}

/**
 * Add a message to a DM conversation.
 * Only accepted participants can send messages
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
    const participant = record.participants.find((p) => p.userId === user.userId);
    if (!participant) {
      throw new Error(`user ${user.username} sent to conversation they're not in`);
    }
    if (participant.status !== "accepted") {
      throw new Error(
        `user ${user.username} tried to send in a conversation they haven't accepted`,
      );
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
    if (!record.participants.some((p) => p.userId === user.userId)) {
      throw new Error(`user ${user.username} tried to leave conversation they're not in`);
    }
    const remaining = record.participants.filter((p) => p.userId !== user.userId);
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

/**
 * Accept a pending DM conversation. Changes the user's status
 * from "pending" to "accepted", allowing them to see messages and send.
 *
 * @param conversationId - The conversation to accept
 * @param user - The authenticated user accepting
 * @returns the conversation info with messages now visible
 */
export async function acceptDM(
  conversationId: string,
  user: UserWithId,
): Promise<DMConversationInfo> {
  return withDMLock(conversationId, async () => {
    const record = await DMRepo.find(conversationId);
    if (!record) {
      throw new Error(`user ${user.username} tried to accept invalid conversation`);
    }

    const participant = record.participants.find((p) => p.userId === user.userId);
    if (!participant) {
      throw new Error(`user ${user.username} tried to accept conversation they're not in`);
    }
    if (participant.status === "accepted") {
      throw new Error(`user ${user.username} tried to accept conversation they already accepted`);
    }

    const updatedParticipants = record.participants.map((p) =>
      p.userId === user.userId ? { ...p, status: "accepted" as const } : p,
    );

    await DMRepo.set(conversationId, {
      ...record,
      participants: updatedParticipants,
    });

    return populateDMConversationInfo(conversationId, user.userId);
  });
}

/**
 * Decline a pending DM conversation. Removes the user from participants entirely.
 *
 * @param conversationId - The conversation to decline
 * @param user - The authenticated user declining
 */
export async function declineDM(conversationId: string, user: UserWithId): Promise<void> {
  return withDMLock(conversationId, async () => {
    const record = await DMRepo.find(conversationId);
    if (!record) {
      throw new Error(`user ${user.username} tried to decline invalid conversation`);
    }

    const participant = record.participants.find((p) => p.userId === user.userId);
    if (!participant) {
      throw new Error(`user ${user.username} tried to decline conversation they're not in`);
    }

    const remaining = record.participants.filter((p) => p.userId !== user.userId);

    if (remaining.length === 0) {
      await DMRepo.delete(conversationId);
      return;
    }

    await DMRepo.set(conversationId, {
      ...record,
      participants: remaining,
    });
  });
}
