import { describe, it, expect, beforeEach } from "vitest";
import { FollowersRepo } from "../../src/repository.ts";
import {
  blockFollower,
  followUser,
  getFriends,
  isFriend,
  removeFollower,
  unblockFollower,
  unFollowUser,
  getUserFollowingInfo,
  saveFollowingRecord,
} from "../../src/services/following.service.ts";
import { createUser, populateSafeUserInfo } from "../../src/services/user.service.ts";
import { getUserByUsername } from "../../src/services/auth.service.ts";
import type { FollowingRecord } from "../../src/models.ts";

beforeEach(async () => {
  await FollowersRepo.clear();
  await createUser("drake", "drakepassword", new Date(), [], false);
  await createUser("christi", "rocky", new Date(), [], false);
  await createUser("kaelynn", "pass", new Date(), [], false);
  await createUser("julia", "passs", new Date(), [], false);
  await createUser("grace", "passs", new Date(), [], false);
  await createUser("drake", "drakepassword", new Date(), [], false);
  await createUser("christi", "rocky", new Date(), [], false);
});

describe("saveFollowingRecord", () => {
  it("should update a following record with new information", async () => {
    const newFollower = (await getUserByUsername("kaelynn"))!;
    const newRecord: FollowingRecord = {
      blocked: [],
      followers: [],
      following: [newFollower.userId],
    };
    const save = await saveFollowingRecord("christi", newRecord);
    expect(save).not.toEqual(null);
  });
});

describe("getFriends", () => {
  it("should return a user's friend list", async () => {
    await followUser("kaelynn", "julia");
    await followUser("julia", "kaelynn");
    const isFriends = await getFriends("kaelynn");
    const friendID = (await getUserByUsername("julia"))!;
    const friendInfo = await populateSafeUserInfo(friendID.userId);
    expect(isFriends).toEqual([
      {
        username: friendInfo.username,
        display: "julia",
        createdAt: friendInfo.createdAt,
        achievements: [],
        showAchievements: false,
      },
    ]);
  });
  it("should throw an error for an unknown user", async () => {
    await expect(getFriends("rando")).rejects.toThrow("User not found");
  });
});

describe("saveFollowingRecord", () => {
  it("should update a following record with new information", async () => {
    const newFollower = (await getUserByUsername("kaelynn"))!;
    const newRecord: FollowingRecord = {
      blocked: [],
      followers: [],
      following: [newFollower.userId],
    };
    const save = await saveFollowingRecord("christi", newRecord);
    expect(save).not.toEqual(null);
  });
});

describe("getFriends", () => {
  it("should throw an error for an unknown user", async () => {
    await expect(getFriends("rando")).rejects.toThrow("User not found");
  });
});

describe("followUser", () => {
  it("should update following and followers list", async () => {
    const user0 = await followUser("kaelynn", "julia");
    expect(user0.user).toMatchObject({ username: "julia", display: "julia" });
    expect(user0.relationship).toStrictEqual({
      isSelf: false,
      isFollowing: true,
      followsYou: false,
      isBlocked: false,
      hasBlockedYou: false,
    });
    expect(user0.followers).toContainEqual(
      expect.objectContaining({ username: "kaelynn", display: "kaelynn" }),
    );
  });

  it("should prevent you from following a user that blocked you", async () => {
    await blockFollower("kaelynn", "julia");
    await expect(followUser("kaelynn", "julia")).rejects.toThrow("you cannot follow this user");
  });
  it("should prevent a user from following themselves", async () => {
    await expect(followUser("kaelynn", "kaelynn")).rejects.toThrow();
  });
});

describe("unFollowUser", () => {
  it("should remove a follow relationship", async () => {
    await followUser("kaelynn", "julia");
    const user0 = await unFollowUser("kaelynn", "julia");
    expect(user0.relationship.isFollowing).toBe(false);
    expect(user0.followers).not.toContain(
      expect.objectContaining({ username: "julia", display: "julia" }),
    );
  });
  it("cannot unfollow a user if that user does not already follow them", async () => {
    await expect(unFollowUser("julia", "kaelynn")).rejects.toThrow(
      "you have to follow someone first to unfollow them",
    );
  });
});

describe("removeFollower", () => {
  it("should remove a follower from both the user's followers and the follower's following", async () => {
    await followUser("kaelynn", "julia");
    const user0 = await removeFollower("kaelynn", "julia");
    expect(user0.relationship.isSelf).toBe(true);
    expect(user0.followers).toStrictEqual([]);
    const follower = (await getUserByUsername("julia"))!;
    const followerRecord = await FollowersRepo.get(follower.userId);
    expect(followerRecord.following).toStrictEqual([]);
  });
});

describe("getFriends", () => {
  it("should only return users with a mutual follow relationship", async () => {
    await followUser("kaelynn", "julia");
    await followUser("julia", "kaelynn");
    await followUser("kaelynn", "grace");
    await blockFollower("grace", "kaelynn");
    const friends = await getFriends("kaelynn");
    const gracesFriends = await getFriends("grace");
    expect(friends).toContainEqual(
      expect.objectContaining({ username: "julia", display: "julia" }),
    );
    expect(friends).not.toContainEqual(
      expect.objectContaining({ username: "grace", display: "grace" }),
    );
    expect(gracesFriends).not.toContainEqual(
      expect.objectContaining({ username: "kaelynn", display: "kaelynn" }),
    );
  });
});

describe("blockFollower", () => {
  it("should remove both directions of follow (user's followers and target's following)", async () => {
    await followUser("kaelynn", "grace");
    await followUser("grace", "kaelynn");
    const oneDirection = await isFriend("grace", "kaelynn");
    const otherDirection = await isFriend("kaelynn", "grace");
    expect(oneDirection).toBe(true);
    expect(otherDirection).toBe(true);
    const result = await blockFollower("kaelynn", "grace");
    expect(result.followers).toStrictEqual([]);
    expect(result.following).toStrictEqual([]);
    const owner = (await getUserByUsername("kaelynn"))!;
    const follower = (await getUserByUsername("grace"))!;
    const ownerRecord = await FollowersRepo.get(owner.userId);
    const followerRecord = await FollowersRepo.get(follower.userId);
    expect(ownerRecord.blocked).toContain(follower.userId);
    expect(ownerRecord.followers).toStrictEqual([]);
    expect(ownerRecord.following).toStrictEqual([]);
    expect(followerRecord.followers).toStrictEqual([]);
    expect(followerRecord.following).toStrictEqual([]);
  });
});

describe("unblockFollower", () => {
  it("should remove a user from the owner's blocked list", async () => {
    await blockFollower("kaelynn", "grace");
    const result = await unblockFollower("kaelynn", "grace");
    expect(result.relationship.isBlocked).toBe(false);
    const owner = (await getUserByUsername("kaelynn"))!;
    const ownerRecord = await FollowersRepo.get(owner.userId);
    expect(ownerRecord.blocked).toStrictEqual([]);
  });

  it("should remove user from only owner's blocked list if both users block each other", async () => {
    await blockFollower("kaelynn", "grace");
    const result1 = await blockFollower("grace", "kaelynn");
    expect(result1.relationship.isBlocked).toBe(true);
    const result = await unblockFollower("kaelynn", "grace");
    expect(result.relationship.isBlocked).toBe(false);
    const owner = (await getUserByUsername("grace"))!;
    const stillBlocked = (await getUserByUsername("kaelynn"))!;
    const ownerRecord = await FollowersRepo.get(owner.userId);
    expect(ownerRecord.blocked).toStrictEqual([stillBlocked.userId]);
  });
});

describe("getUserSocialInfo", () => {
  it("should include friends only when viewing your own profile", async () => {
    await followUser("kaelynn", "julia");
    await followUser("julia", "kaelynn");
    const ownFollowing = await getUserFollowingInfo("kaelynn", "kaelynn");
    expect(ownFollowing.relationship.isSelf).toBe(true);
    expect(ownFollowing.friends).toContainEqual(
      expect.objectContaining({ username: "julia", display: "julia" }),
    );
    const otherFollowing = await getUserFollowingInfo("julia", "kaelynn");
    expect(otherFollowing.relationship.isSelf).toBe(false);
    expect(otherFollowing.friends).toBeUndefined();
    expect(otherFollowing.relationship.followsYou).toBe(true);
    expect(otherFollowing.relationship.hasBlockedYou).toBe(false);
  });

  it("should throw for unknown users", async () => {
    await expect(getUserFollowingInfo("kaelynn", "rando")).rejects.toThrow("User not found");
  });

  it("should show when the target user has blocked the viewer", async () => {
    await blockFollower("julia", "kaelynn");
    const socialInfo = await getUserFollowingInfo("kaelynn", "julia");
    expect(socialInfo.relationship.hasBlockedYou).toBe(true);
  });
});

describe("isFriend", () => {
  it("should return true if two people follow each other", async () => {
    await followUser("kaelynn", "drake");
    await followUser("drake", "kaelynn");
    const friendsWithDrake = await isFriend("kaelynn", "drake");
    const friendsWithKaelynn = await isFriend("drake", "kaelynn");
    expect(friendsWithDrake).toBe(true);
    expect(friendsWithKaelynn).toBe(true);
    await unFollowUser("kaelynn", "drake");
    const stillFriendsWithDrake = await isFriend("kaelynn", "drake");
    expect(stillFriendsWithDrake).toBe(false);
  });
});
