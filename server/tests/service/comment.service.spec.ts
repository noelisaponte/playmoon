import { describe, it, expect } from "vitest";
import { getUserByUsername } from "../../src/services/auth.service.ts";
import { createComment, populateCommentInfo } from "../../src/services/comment.service.ts";
import { CommentRepo } from "../../src/repository.ts";
import type { UserWithId } from "../../src/types.ts";

async function getUser(username: string): Promise<UserWithId> {
  const u = await getUserByUsername(username);
  if (!u) throw new Error(`User ${username} not found`);
  return { userId: u.userId, username };
}

describe("createComment", () => {
  it("should create a comment with the correct fields", async () => {
    const user = await getUser("user0");
    const now = new Date();
    const comment = await createComment(user, "hello world", now);
    expect(comment.text).toBe("hello world");
    expect(comment.createdAt).toEqual(now);
    expect(comment.createdBy.username).toBe("user0");
    expect(comment.commentId).toEqual(expect.any(String));
    expect(comment.editedAt).toBeUndefined();
  });

  it("should return distinct ids for two comments", async () => {
    const user = await getUser("user1");
    const c1 = await createComment(user, "first", new Date());
    const c2 = await createComment(user, "second", new Date());
    expect(c1.commentId).not.toBe(c2.commentId);
  });
});

describe("populateCommentInfo", () => {
  it("should return editedAt as undefined when not set", async () => {
    const user = await getUser("user0");
    const comment = await createComment(user, "no edit", new Date());
    const info = await populateCommentInfo(comment.commentId);
    expect(info.editedAt).toBeUndefined();
  });

  it("should return editedAt as a Date when set", async () => {
    const user = await getUser("user0");
    const comment = await createComment(user, "will be edited", new Date());
    const editedAt = new Date("2025-01-01T00:00:00.000Z");
    const record = await CommentRepo.get(comment.commentId);
    await CommentRepo.set(comment.commentId, { ...record, editedAt: editedAt.toISOString() });
    const info = await populateCommentInfo(comment.commentId);
    expect(info.editedAt).toEqual(editedAt);
  });

  it("should throw for an invalid comment id", async () => {
    await expect(populateCommentInfo("not-a-real-id")).rejects.toThrow();
  });
});
