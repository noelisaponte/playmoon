import { describe, it, expect, beforeEach } from "vitest";
import { createMessage, getMessagesById } from "../../src/services/message.service.ts";
import { MessageRepo } from "../../src/repository.ts";
import { getUserByUsername } from "../../src/services/auth.service.ts";
import type { UserWithId } from "../../src/types.ts";
import "../setup.ts";
import { createUser } from "../../src/services/user.service.ts";

let testUser: UserWithId;

beforeEach(async () => {
  await createUser("kaelynn", "pass", new Date(), [], false);
  const found = await getUserByUsername("kaelynn");
  if (!found) throw new Error("kaelynn not found after creation");
  testUser = found;
});

describe("createMessage", () => {
  it("should create a message and return it with the correct fields", async () => {
    const now = new Date("2025-06-15T12:00:00Z");
    const message = await createMessage(testUser, "hello world", now);

    expect(message).toHaveProperty("messageId");
    expect(message.text).toBe("hello world");
    expect(message.createdAt).toEqual(now);
    expect(message.createdBy.username).toBe(testUser.username);
  });

  it("should store the message in the repository", async () => {
    const message = await createMessage(testUser, "stored message", new Date());
    const stored = await MessageRepo.find(message.messageId);

    expect(stored).not.toBeNull();
    expect(stored!.text).toBe("stored message");
    expect(stored!.createdBy).toBe(testUser.userId);
  });

  it("should generate unique message IDs", async () => {
    const msg1 = await createMessage(testUser, "first", new Date());
    const msg2 = await createMessage(testUser, "second", new Date());

    expect(msg1.messageId).not.toBe(msg2.messageId);
  });

  it("should handle empty text", async () => {
    const message = await createMessage(testUser, "", new Date());

    expect(message.text).toBe("");
  });

  it("should populate the createdBy field with full user info", async () => {
    const message = await createMessage(testUser, "test", new Date());

    expect(message.createdBy).toHaveProperty("username");
    expect(message.createdBy).toHaveProperty("display");
    expect(message.createdBy).toHaveProperty("createdAt");
    expect(message.createdBy.username).toBe(testUser.username);
  });
});

describe("getMessagesById", () => {
  it("should return an empty array for an empty list of IDs", async () => {
    const messages = await getMessagesById([]);

    expect(messages).toEqual([]);
  });

  it("should return a single message by ID", async () => {
    const created = await createMessage(testUser, "find me", new Date());
    const messages = await getMessagesById([created.messageId]);

    expect(messages).toHaveLength(1);
    expect(messages[0].text).toBe("find me");
    expect(messages[0].messageId).toBe(created.messageId);
  });

  it("should return multiple messages in the same order as the IDs", async () => {
    const msg1 = await createMessage(testUser, "first", new Date());
    const msg2 = await createMessage(testUser, "second", new Date());
    const msg3 = await createMessage(testUser, "third", new Date());
    const messages = await getMessagesById([msg1.messageId, msg2.messageId, msg3.messageId]);
    expect(messages).toHaveLength(3);
    expect(messages[0].text).toBe("first");
    expect(messages[1].text).toBe("second");
    expect(messages[2].text).toBe("third");
  });

  it("should return messages in the requested order, not creation order", async () => {
    const msg1 = await createMessage(testUser, "alpha", new Date());
    const msg2 = await createMessage(testUser, "beta", new Date());
    const messages = await getMessagesById([msg2.messageId, msg1.messageId]);
    expect(messages).toHaveLength(2);
    expect(messages[0].text).toBe("beta");
    expect(messages[1].text).toBe("alpha");
  });

  it("should throw for an invalid message ID", async () => {
    await expect(getMessagesById(["nonexistent-id"])).rejects.toThrow();
  });

  it("should throw if any ID in the list is invalid", async () => {
    const valid = await createMessage(testUser, "valid", new Date());
    await expect(getMessagesById([valid.messageId, "nonexistent-id"])).rejects.toThrow();
  });

  it("should handle duplicate IDs and return the same message twice", async () => {
    const msg = await createMessage(testUser, "duplicate", new Date());
    const messages = await getMessagesById([msg.messageId, msg.messageId]);
    expect(messages).toHaveLength(2);
    expect(messages[0].text).toBe("duplicate");
    expect(messages[1].text).toBe("duplicate");
    expect(messages[0].messageId).toBe(messages[1].messageId);
  });
});
