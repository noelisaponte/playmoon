import {
  UserRepo,
  AuthRepo,
  DMRepo,
  GameRepo,
  ThreadRepo,
  CommentRepo,
  ChatRepo,
  MessageRepo,
  FollowersRepo,
} from "../repository.ts";
import { leaveDM } from "./dm.service.ts";
import { saveFollowingRecord } from "./following.service.ts";
import type { UserWithId } from "../types.ts";

/**
 * Permanently deletes a user account and cleans up all related data:
 * - Removes from all DM conversations
 * - Deletes all messages they sent
 * - Removes from all games
 * - Deletes their forum threads and comments
 * - Removes from all followers/following lists
 * - Deletes the user and auth records
 *
 * @param user - The authenticated user to delete
 */
export async function deleteUserAccount(user: UserWithId): Promise<void> {
  const userId = user.userId;

  const dmKeys = await DMRepo.getAllKeys();
  for (const key of dmKeys) {
    const dm = await DMRepo.get(key);
    if (dm.participants.some((p) => p.userId === userId)) {
      await leaveDM(key, user);
    }
  }

  const messageKeys = await MessageRepo.getAllKeys();
  for (const key of messageKeys) {
    const message = await MessageRepo.get(key);
    if (message.createdBy === userId) {
      await MessageRepo.delete(key);
      const chatKeys = await ChatRepo.getAllKeys();
      for (const chatKey of chatKeys) {
        const chat = await ChatRepo.get(chatKey);
        if (chat.messages.includes(key)) {
          await ChatRepo.set(chatKey, {
            ...chat,
            messages: chat.messages.filter((m) => m !== key),
          });
        }
      }

      for (const dmKey of dmKeys) {
        const dm = await DMRepo.find(dmKey);
        if (dm && dm.messages.includes(key)) {
          await DMRepo.set(dmKey, {
            ...dm,
            messages: dm.messages.filter((m) => m !== key),
          });
        }
      }
    }
  }
  const gameKeys = await GameRepo.getAllKeys();
  for (const key of gameKeys) {
    const game = await GameRepo.get(key);
    if (game.players.includes(userId)) {
      const remainingPlayers = game.players.filter((p) => p !== userId);
      if (remainingPlayers.length === 0) {
        await GameRepo.delete(key);
      } else {
        await GameRepo.set(key, { ...game, players: remainingPlayers });
      }
    }
  }
  const threadKeys = await ThreadRepo.getAllKeys();
  for (const key of threadKeys) {
    const thread = await ThreadRepo.get(key);
    if (thread.createdBy === userId) {
      for (const commentId of thread.comments) {
        await CommentRepo.delete(commentId);
      }
      await ThreadRepo.delete(key);
    } else {
      const remainingComments: string[] = [];
      for (const commentId of thread.comments) {
        const comment = await CommentRepo.find(commentId);
        if (comment && comment.createdBy === userId) {
          await CommentRepo.delete(commentId);
        } else {
          remainingComments.push(commentId);
        }
      }
      if (remainingComments.length !== thread.comments.length) {
        await ThreadRepo.set(key, { ...thread, comments: remainingComments });
      }
    }
  }

  const followRecord = await FollowersRepo.find(userId);
  if (followRecord) {
    for (const followerId of followRecord.followers) {
      const followerRecord = await FollowersRepo.find(followerId);
      if (followerRecord) {
        await saveFollowingRecord(followerId, {
          ...followerRecord,
          following: followerRecord.following.filter((id) => id !== userId),
        });
      }
    }

    for (const followingId of followRecord.following) {
      const followingRecord = await FollowersRepo.find(followingId);
      if (followingRecord) {
        await saveFollowingRecord(followingId, {
          ...followingRecord,
          followers: followingRecord.followers.filter((id) => id !== userId),
        });
      }
    }

    for (const blockedId of followRecord.blocked) {
      const blockedRecord = await FollowersRepo.find(blockedId);
      if (blockedRecord) {
        await saveFollowingRecord(blockedId, {
          ...blockedRecord,
          blocked: blockedRecord.blocked.filter((id) => id !== userId),
        });
      }
    }

    await FollowersRepo.delete(userId);
  }

  const authKeys = await AuthRepo.getAllKeys();
  for (const key of authKeys) {
    const auth = await AuthRepo.get(key);
    if (auth.userId === userId) {
      await AuthRepo.delete(key);
      break;
    }
  }
  await UserRepo.delete(userId);
}
