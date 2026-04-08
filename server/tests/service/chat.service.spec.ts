import { describe, it, expect, beforeEach } from "vitest";
import {
  createChat,
  forceChatById,
  addMessageToChat,
  addMoveLogToChat,
  getMoveLog,
} from "../../src/services/chat.service.ts";
import { createMessage } from "../../src/services/message.service.ts";
import { ChatRepo } from "../../src/repository.ts";
import { getUserByUsername } from "../../src/services/auth.service.ts";
import type { UserWithId } from "../../src/types.ts";
import "../setup.ts";
import { createUser } from "../../src/services/user.service.ts";

let testUser: UserWithId;
let chatId: string;

beforeEach(async () => {
  await createUser("kaelynn", "pass", new Date(), [], false);
  const found = await getUserByUsername("kaelynn");
  if (!found) throw new Error("kaelynn not found after creation");
  testUser = found;
  const chat = await createChat(new Date());
  chatId = chat.chatId;
});

describe("createChat", () => {
  it("should create a chat with empty messages and moveLog", async () => {
    const chat = await createChat(new Date("2025-01-01"));

    expect(chat).toHaveProperty("chatId");
    expect(chat.messages).toEqual([]);
    expect(chat.moveLog).toEqual([]);
    expect(chat.createdAt).toBeInstanceOf(Date);
  });

  it("should store the chat in the repository", async () => {
    const chat = await createChat(new Date());
    const stored = await ChatRepo.find(chat.chatId);

    expect(stored).not.toBeNull();
    expect(stored!.messages).toEqual([]);
    expect(stored!.moveLog).toEqual([]);
  });

  it("should create unique chat IDs", async () => {
    const chat1 = await createChat(new Date());
    const chat2 = await createChat(new Date());

    expect(chat1.chatId).not.toBe(chat2.chatId);
  });
});

describe("forceChatById", () => {
  it("should return a chat for a valid ID", async () => {
    const chat = await forceChatById(chatId, testUser);

    expect(chat.chatId).toBe(chatId);
    expect(chat.messages).toEqual([]);
    expect(chat.moveLog).toEqual([]);
  });

  it("should throw for an invalid chat ID", async () => {
    await expect(forceChatById("nonexistent-id", testUser)).rejects.toThrow(
      "accessed invalid chat id",
    );
  });
});

describe("addMessageToChat", () => {
  it("should add a message to the chat", async () => {
    const message = await createMessage(testUser, "hello", new Date());
    const updated = await addMessageToChat(chatId, testUser, message.messageId);

    expect(updated.messages).toHaveLength(1);
    expect(updated.messages[0].text).toBe("hello");
  });

  it("should add multiple messages in order", async () => {
    const msg1 = await createMessage(testUser, "first", new Date());
    const msg2 = await createMessage(testUser, "second", new Date());

    await addMessageToChat(chatId, testUser, msg1.messageId);
    const updated = await addMessageToChat(chatId, testUser, msg2.messageId);

    expect(updated.messages).toHaveLength(2);
    expect(updated.messages[0].text).toBe("first");
    expect(updated.messages[1].text).toBe("second");
  });

  it("should throw for an invalid chat ID", async () => {
    const message = await createMessage(testUser, "hello", new Date());

    await expect(addMessageToChat("nonexistent-id", testUser, message.messageId)).rejects.toThrow(
      "sent to invalid chat id",
    );
  });

  it("should not lose messages when two are added concurrently", async () => {
    const msg1 = await createMessage(testUser, "message A", new Date());
    const msg2 = await createMessage(testUser, "message B", new Date());
    await Promise.all([
      addMessageToChat(chatId, testUser, msg1.messageId),
      addMessageToChat(chatId, testUser, msg2.messageId),
    ]);
    const stored = await ChatRepo.get(chatId);
    expect(stored.messages).toHaveLength(2);
    expect(stored.messages).toContain(msg1.messageId);
    expect(stored.messages).toContain(msg2.messageId);
  });
});

describe("addMoveLogToChat", () => {
  it("should add a move log entry to the chat", async () => {
    const now = new Date();
    const result = await addMoveLogToChat(chatId, " took one token", testUser, now);

    expect(result.chatId).toBe(chatId);
    expect(result.moveDescription).toBe(" took one token");
    expect(result.createdAt).toEqual(now);
    expect(result.user.username).toBe(testUser.username);
  });

  it("should persist the move log entry in the repository", async () => {
    await addMoveLogToChat(chatId, " took two tokens", testUser, new Date());

    const stored = await ChatRepo.get(chatId);
    expect(stored.moveLog).toHaveLength(1);
    expect(stored.moveLog[0].moveDescription).toBe(" took two tokens");
    expect(stored.moveLog[0].userId).toBe(testUser.userId);
  });

  it("should add multiple move log entries in order", async () => {
    await addMoveLogToChat(chatId, "move 1", testUser, new Date());
    await addMoveLogToChat(chatId, "move 2", testUser, new Date());

    const stored = await ChatRepo.get(chatId);
    expect(stored.moveLog).toHaveLength(2);
    expect(stored.moveLog[0].moveDescription).toBe("move 1");
    expect(stored.moveLog[1].moveDescription).toBe("move 2");
  });

  it("should throw for an invalid chat ID", async () => {
    await expect(addMoveLogToChat("nonexistent-id", "move", testUser, new Date())).rejects.toThrow(
      "move log added to invalid chat id",
    );
  });

  it("should not lose entries when two are added concurrently", async () => {
    await Promise.all([
      addMoveLogToChat(chatId, "move A", testUser, new Date()),
      addMoveLogToChat(chatId, "move B", testUser, new Date()),
    ]);

    const stored = await ChatRepo.get(chatId);
    expect(stored.moveLog).toHaveLength(2);

    const descriptions = stored.moveLog.map((e) => e.moveDescription);
    expect(descriptions).toContain("move A");
    expect(descriptions).toContain("move B");
  });
});

describe("getMoveLog", () => {
  it("should return an empty array for a chat with no moves", async () => {
    const log = await getMoveLog(chatId);
    expect(log).toEqual([]);
  });

  it("should return move log entries after they are added", async () => {
    await addMoveLogToChat(chatId, "first move", testUser, new Date());
    await addMoveLogToChat(chatId, "second move", testUser, new Date());

    const log = await getMoveLog(chatId);
    expect(log).toHaveLength(2);
    expect(log[0].moveDescription).toBe("first move");
    expect(log[1].moveDescription).toBe("second move");
  });

  it("should return an empty array for a nonexistent chat", async () => {
    const log = await getMoveLog("nonexistent-id");
    expect(log).toEqual([]);
  });
});
