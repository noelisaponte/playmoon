import { describe, it, expect, beforeEach } from "vitest";
import {
  createDM,
  addParticipantToDM,
  getDMById,
  getDMsForUser,
  addMessageToDM,
  leaveDM,
  acceptDM,
  declineDM,
} from "../../src/services/dm.service.ts";
import { createUser } from "../../src/services/user.service.ts";
import { getUserByUsername } from "../../src/services/auth.service.ts";
import { followUser } from "../../src/services/following.service.ts";
import type { UserWithId } from "../../src/types.ts";
import "../setup.ts";

let user1: UserWithId;
let user2: UserWithId;
let user3: UserWithId;

beforeEach(async () => {
  await createUser("alice", "pass", new Date(), [], false);
  await createUser("bob", "pass", new Date(), [], false);
  await createUser("carol", "pass", new Date(), [], false);

  const found1 = await getUserByUsername("alice");
  const found2 = await getUserByUsername("bob");
  const found3 = await getUserByUsername("carol");
  if (!found1 || !found2 || !found3) throw new Error("user setup failed");
  user1 = found1;
  user2 = found2;
  user3 = found3;
});

describe("createDM", () => {
  it("should create a conversation with the creator as the only accepted participant", async () => {
    const convo = await createDM(user1);

    expect(convo).toHaveProperty("conversationId");
    expect(convo.participants).toHaveLength(1);
    expect(convo.participants[0].user.username).toBe("alice");
    expect(convo.participants[0].status).toBe("accepted");
    expect(convo.messages).toEqual([]);
  });

  it("should generate unique conversation IDs", async () => {
    const convo1 = await createDM(user1);
    const convo2 = await createDM(user1);

    expect(convo1.conversationId).not.toBe(convo2.conversationId);
  });

  it("should set createdAt and lastMessageAt", async () => {
    const convo = await createDM(user1);

    expect(convo.createdAt).toBeInstanceOf(Date);
    expect(convo.lastMessageAt).toBeInstanceOf(Date);
  });
});

describe("addParticipantToDM", () => {
  it("should add a non-friend as pending", async () => {
    const convo = await createDM(user1);
    const updated = await addParticipantToDM(convo.conversationId, user1, user2.userId);

    expect(updated.participants).toHaveLength(2);
    const added = updated.participants.find((p) => p.user.username === "bob");
    expect(added).toBeDefined();
    expect(added!.status).toBe("pending");
  });

  it("should add a friend as accepted", async () => {
    await followUser("alice", "bob");
    await followUser("bob", "alice");

    const convo = await createDM(user1);
    const updated = await addParticipantToDM(convo.conversationId, user1, user2.userId);

    const added = updated.participants.find((p) => p.user.username === "bob");
    expect(added).toBeDefined();
    expect(added!.status).toBe("accepted");
  });

  it("should throw for an invalid conversation ID", async () => {
    await expect(addParticipantToDM("nonexistent-id", user1, user2.userId)).rejects.toThrow(
      "invalid conversation",
    );
  });

  it("should throw if the adding user hasn't accepted the conversation", async () => {
    const convo = await createDM(user1);
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    // user2 is pending — they shouldn't be able to add someone
    await expect(addParticipantToDM(convo.conversationId, user2, user3.userId)).rejects.toThrow(
      "haven't accepted",
    );
  });

  it("should throw if the participant is already in the conversation", async () => {
    const convo = await createDM(user1);
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    await expect(addParticipantToDM(convo.conversationId, user1, user2.userId)).rejects.toThrow(
      "already in the conversation",
    );
  });
});

describe("getDMById", () => {
  it("should return a conversation for a valid participant", async () => {
    const convo = await createDM(user1);
    const result = await getDMById(convo.conversationId, user1);

    expect(result).not.toBeNull();
    expect(result!.conversationId).toBe(convo.conversationId);
  });

  it("should return null for a nonexistent conversation", async () => {
    const result = await getDMById("nonexistent-id", user1);
    expect(result).toBeNull();
  });

  it("should return null if the user is not a participant", async () => {
    const convo = await createDM(user1);
    const result = await getDMById(convo.conversationId, user2);
    expect(result).toBeNull();
  });
});

describe("getDMsForUser", () => {
  it("should return an empty list when the user has no conversations", async () => {
    const convos = await getDMsForUser(user1);
    expect(convos).toEqual([]);
  });

  it("should return conversations the user is part of", async () => {
    const convo = await createDM(user1);
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    const convos = await getDMsForUser(user1);
    expect(convos).toHaveLength(1);
    expect(convos[0].conversationId).toBe(convo.conversationId);
  });

  it("should include pending conversations for the added user", async () => {
    const convo = await createDM(user1);
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    const convos = await getDMsForUser(user2);
    expect(convos).toHaveLength(1);
    expect(convos[0].messages).toEqual([]);
  });

  it("should auto-delete conversations where the user is alone", async () => {
    // createDM makes a solo conversation — getDMsForUser should clean it up
    await createDM(user1);
    const convos = await getDMsForUser(user1);
    expect(convos).toEqual([]);
  });

  it("should sort by most recent message", async () => {
    const convo1 = await createDM(user1);
    await addParticipantToDM(convo1.conversationId, user1, user2.userId);

    const convo2 = await createDM(user1);
    await addParticipantToDM(convo2.conversationId, user1, user3.userId);

    // Send a message in convo1 so it becomes more recent
    await addMessageToDM(convo1.conversationId, user1, "bump");

    const convos = await getDMsForUser(user1);
    expect(convos).toHaveLength(2);
    expect(convos[0].conversationId).toBe(convo1.conversationId);
  });

  it("should not include conversations the user is not in", async () => {
    const convo = await createDM(user1);
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    const convos = await getDMsForUser(user3);
    expect(convos).toEqual([]);
  });
});

describe("addMessageToDM", () => {
  it("should add a message and return it", async () => {
    const convo = await createDM(user1);
    const msg = await addMessageToDM(convo.conversationId, user1, "hello");

    expect(msg.text).toBe("hello");
    expect(msg.createdBy.username).toBe("alice");
  });

  it("should persist the message in the conversation", async () => {
    const convo = await createDM(user1);
    await addMessageToDM(convo.conversationId, user1, "stored");

    const fetched = await getDMById(convo.conversationId, user1);
    expect(fetched!.messages).toHaveLength(1);
    expect(fetched!.messages[0].text).toBe("stored");
  });

  it("should update lastMessageAt", async () => {
    const convo = await createDM(user1);
    const before = convo.lastMessageAt;

    // Small delay so timestamps differ
    await new Promise((r) => setTimeout(r, 10));
    await addMessageToDM(convo.conversationId, user1, "new msg");

    const fetched = await getDMById(convo.conversationId, user1);
    expect(fetched!.lastMessageAt.getTime()).toBeGreaterThan(before.getTime());
  });

  it("should throw for an invalid conversation ID", async () => {
    await expect(addMessageToDM("nonexistent-id", user1, "hello")).rejects.toThrow(
      "invalid conversation",
    );
  });

  it("should throw if the user is not a participant", async () => {
    const convo = await createDM(user1);

    await expect(addMessageToDM(convo.conversationId, user2, "sneaky")).rejects.toThrow("not in");
  });

  it("should throw if the user has not accepted the conversation", async () => {
    const convo = await createDM(user1);
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    await expect(addMessageToDM(convo.conversationId, user2, "pending msg")).rejects.toThrow(
      "haven't accepted",
    );
  });

  it("should not lose messages when two are sent concurrently", async () => {
    const convo = await createDM(user1);

    await Promise.all([
      addMessageToDM(convo.conversationId, user1, "message A"),
      addMessageToDM(convo.conversationId, user1, "message B"),
    ]);

    const fetched = await getDMById(convo.conversationId, user1);
    expect(fetched!.messages).toHaveLength(2);
    const texts = fetched!.messages.map((m) => m.text);
    expect(texts).toContain("message A");
    expect(texts).toContain("message B");
  });
});

describe("leaveDM", () => {
  it("should remove the user from participants", async () => {
    const convo = await createDM(user1);
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    const updated = await leaveDM(convo.conversationId, user1);
    expect(updated).not.toBeNull();
    expect(updated!.participants).toHaveLength(1);
    expect(updated!.participants[0].user.username).toBe("bob");
  });

  it("should delete the conversation if the last participant leaves", async () => {
    const convo = await createDM(user1);
    const result = await leaveDM(convo.conversationId, user1);

    expect(result).toBeNull();

    const fetched = await getDMById(convo.conversationId, user1);
    expect(fetched).toBeNull();
  });

  it("should throw for an invalid conversation ID", async () => {
    await expect(leaveDM("nonexistent-id", user1)).rejects.toThrow("invalid conversation");
  });

  it("should throw if the user is not a participant", async () => {
    const convo = await createDM(user1);

    await expect(leaveDM(convo.conversationId, user2)).rejects.toThrow("not in");
  });
});

describe("acceptDM", () => {
  it("should change status from pending to accepted", async () => {
    const convo = await createDM(user1);
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    const accepted = await acceptDM(convo.conversationId, user2);
    const participant = accepted.participants.find((p) => p.user.username === "bob");
    expect(participant).toBeDefined();
    expect(participant!.status).toBe("accepted");
  });

  it("should allow the user to see messages after accepting", async () => {
    const convo = await createDM(user1);
    await addMessageToDM(convo.conversationId, user1, "secret");
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    // Before accepting — messages hidden
    const pending = await getDMById(convo.conversationId, user2);
    expect(pending).not.toBeNull();

    const accepted = await acceptDM(convo.conversationId, user2);
    expect(accepted.messages).toHaveLength(1);
    expect(accepted.messages[0].text).toBe("secret");
  });

  it("should throw for an invalid conversation ID", async () => {
    await expect(acceptDM("nonexistent-id", user1)).rejects.toThrow("invalid conversation");
  });

  it("should throw if the user is not a participant", async () => {
    const convo = await createDM(user1);

    await expect(acceptDM(convo.conversationId, user2)).rejects.toThrow("not in");
  });

  it("should throw if the user already accepted", async () => {
    const convo = await createDM(user1);

    await expect(acceptDM(convo.conversationId, user1)).rejects.toThrow("already accepted");
  });
});

describe("declineDM", () => {
  it("should remove the user from the conversation", async () => {
    const convo = await createDM(user1);
    await addParticipantToDM(convo.conversationId, user1, user2.userId);

    await declineDM(convo.conversationId, user2);

    const fetched = await getDMById(convo.conversationId, user1);
    expect(fetched).not.toBeNull();
    expect(fetched!.participants).toHaveLength(1);
    expect(fetched!.participants[0].user.username).toBe("alice");
  });

  it("should delete the conversation if the declining user is the last participant", async () => {
    const convo = await createDM(user1);

    await declineDM(convo.conversationId, user1);

    const fetched = await getDMById(convo.conversationId, user1);
    expect(fetched).toBeNull();
  });

  it("should throw for an invalid conversation ID", async () => {
    await expect(declineDM("nonexistent-id", user1)).rejects.toThrow("invalid conversation");
  });

  it("should throw if the user is not a participant", async () => {
    const convo = await createDM(user1);

    await expect(declineDM(convo.conversationId, user2)).rejects.toThrow("not in");
  });
});
