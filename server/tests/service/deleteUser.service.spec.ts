import { describe, it, expect, beforeEach } from "vitest";
import { deleteUserAccount } from "../../src/services/deleteUser.service.ts";
import {
  AuthRepo,
  ChatRepo,
  CommentRepo,
  DMRepo,
  FollowersRepo,
  GameRepo,
  MessageRepo,
  ThreadRepo,
  UserRepo,
} from "../../src/repository.ts";
import "../setup.ts";
import { createUser } from "../../src/services/user.service.ts";
import { getUserByUsername } from "../../src/services/auth.service.ts";
import { resetEverythingToDefaults } from "../../src/initRepository.ts";
import type { UserWithId } from "../../src/types.ts";

async function getUser(username: string): Promise<UserWithId> {
  const user = await getUserByUsername(username);
  if (!user) throw new Error(`missing user ${username}`);
  return user;
}
beforeEach(async () => {
  await resetEverythingToDefaults();
  await createUser("kaelynn", "pass", new Date(), [], false);
  await createUser("julia", "pass", new Date(), [], false);
  await createUser("grace", "pass", new Date(), [], false);
});

describe("deleteUserAccount", () => {
  it("removes the user from DM participants and deletes their messages from chats and DMs", async () => {
    const user = await getUser("julia");
    const other = await getUser("grace");
    const createdAt = new Date().toISOString();
    const userMessageId = await MessageRepo.add({
      text: "ad;lfkj",
      createdBy: user.userId,
      createdAt,
    });
    const otherMessageId = await MessageRepo.add({
      text: "snjdknak",
      createdBy: other.userId,
      createdAt,
    });
    const chatId = await ChatRepo.add({
      createdAt,
      messages: [userMessageId, otherMessageId],
      moveLog: [],
    });
    const dmId = await DMRepo.add({
      participants: [
        { userId: user.userId, status: "accepted" },
        { userId: other.userId, status: "accepted" },
      ],
      messages: [userMessageId, otherMessageId],
      createdAt,
      lastMessageAt: createdAt,
    });
    await deleteUserAccount(user);
    expect(await MessageRepo.find(userMessageId)).toBeNull();
    expect(await MessageRepo.find(otherMessageId)).not.toBeNull();
    expect(await ChatRepo.get(chatId)).toMatchObject({
      messages: [otherMessageId],
    });
    expect(await DMRepo.get(dmId)).toMatchObject({
      participants: [{ userId: other.userId, status: "accepted" }],
      messages: [otherMessageId],
    });
  });

  it("deletes the threads the user owns and removes the user's comments from other threads", async () => {
    const user = await getUser("julia");
    const other = await getUser("grace");
    const createdAt = new Date().toISOString();
    const ownedCommentId = await CommentRepo.add({
      text: "me comment",
      createdBy: user.userId,
      createdAt,
    });
    const userCommentOnOtherThreadId = await CommentRepo.add({
      text: "ndfkjnakjn",
      createdBy: user.userId,
      createdAt,
    });
    const otherCommentId = await CommentRepo.add({
      text: "you comment",
      createdBy: other.userId,
      createdAt,
    });
    const userThreadId = await ThreadRepo.add({
      title: "my thread",
      text: "me",
      createdAt,
      createdBy: user.userId,
      comments: [ownedCommentId],
    });
    const otherThreadId = await ThreadRepo.add({
      title: "you thread",
      text: "you",
      createdAt,
      createdBy: other.userId,
      comments: [userCommentOnOtherThreadId, otherCommentId],
    });
    await deleteUserAccount(user);
    expect(await ThreadRepo.find(userThreadId)).toBeNull();
    expect(await CommentRepo.find(ownedCommentId)).toBeNull();
    expect(await CommentRepo.find(userCommentOnOtherThreadId)).toBeNull();
    expect(await ThreadRepo.get(otherThreadId)).toMatchObject({
      comments: [otherCommentId],
    });
  });

  it("updates followers and removes records", async () => {
    const user = await getUser("kaelynn");
    const follower = await getUser("grace");
    const followed = await getUser("julia");
    await FollowersRepo.set(user.userId, {
      followers: [follower.userId],
      following: [followed.userId],
      blocked: [follower.userId],
    });
    await FollowersRepo.set(follower.userId, {
      followers: [],
      following: [user.userId],
      blocked: [user.userId],
    });
    await FollowersRepo.set(followed.userId, {
      followers: [user.userId],
      following: [],
      blocked: [],
    });
    await deleteUserAccount(user);
    expect(await FollowersRepo.find(user.userId)).toBeNull();
    expect(await FollowersRepo.get(follower.userId)).toMatchObject({
      following: [],
      blocked: [],
    });
    expect(await FollowersRepo.get(followed.userId)).toMatchObject({
      followers: [],
    });
    const authRecords = await Promise.all(
      (await AuthRepo.getAllKeys()).map(async (key) => AuthRepo.get(key)),
    );
    expect(authRecords.some((auth) => auth.userId === user.userId)).toBe(false);
    expect(await UserRepo.find(user.userId)).toBeNull();
  });

  it("removes the user from multiplayer games and deletes solo games", async () => {
    const user = await getUser("kaelynn");
    const other = await getUser("grace");
    const createdAt = new Date().toISOString();
    const multiplayerGameId = await GameRepo.add({
      type: "nim",
      done: false,
      chat: "many players",
      players: [user.userId, other.userId],
      createdAt,
      createdBy: user.userId,
    });
    const soloGameId = await GameRepo.add({
      type: "nim",
      done: false,
      chat: "one player",
      players: [user.userId],
      createdAt,
      createdBy: user.userId,
    });
    await deleteUserAccount(user);
    expect(await GameRepo.get(multiplayerGameId)).toMatchObject({ players: [other.userId] });
    expect(await GameRepo.find(soloGameId)).toBeNull();
  });
  it("removes the deleted user from a DM but keeps the DM available for the other users", async () => {
    const user = await getUser("julia");
    const other = await getUser("grace");
    const createdAt = new Date().toISOString();
    const dmId = await DMRepo.add({
      participants: [
        { userId: user.userId, status: "accepted" },
        { userId: other.userId, status: "accepted" },
      ],
      messages: [],
      createdAt,
      lastMessageAt: createdAt,
    });
    await deleteUserAccount(user);
    expect(await DMRepo.get(dmId)).toMatchObject({
      participants: [{ userId: other.userId, status: "accepted" }],
      messages: [],
    });
  });
});
