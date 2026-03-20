import { FollowersRepo } from "../repository.ts";
import type { UserFollowingInfo, SafeUserInfo } from "@gamenite/shared";
import { getUserByUsername } from "./auth.service.ts";
import { populateSafeUserInfo } from "./user.service.ts";
import type { FollowingRecord } from "../models.ts";

/**
 * Updates a following record
 * @param userId the id of the user whose record it is
 * @param record the record being updated
 */
async function saveFollowingRecord(userId: string, record: FollowingRecord): Promise<void> {
  await FollowersRepo.set(userId, {
    followers: [...new Set(record.followers)],
    following: [...new Set(record.following)],
    blocked: [...new Set(record.blocked)],
  });
}

/**
 * Retrieves a pair of a user that is following and a target user that is being followed
 * @param username the user following the target user
 * @param targetUsername the target user being followed
 * @returns a pair of the user and the target user
 */
async function getUserPair(username: string, targetUser: string) {
  const user = await getUserByUsername(username);
  const target = await getUserByUsername(targetUser);
  if (!user || !target) {
    throw new Error("User not found");
  }
  return { user, target };
}

/**
 * Returns a user's record of their following
 * @param userId the user's ID being used to locate their record
 * @returns a FollowingRecord
 */
async function getFollowingRecord(userId: string): Promise<FollowingRecord> {
  const record = await FollowersRepo.find(userId);
  if (record) {
    return {
      followers: [...record.followers],
      following: [...record.following],
      blocked: [...record.blocked],
    };
  }
  const created = { followers: [], following: [], blocked: [] };
  await FollowersRepo.set(userId, created);
  return created;
}

async function populateFollowers(userIds: string[]): Promise<SafeUserInfo[]> {
  return Promise.all(userIds.map((userId) => populateSafeUserInfo(userId)));
}
/**
 * Removes an id from a list of ids
 * @param items a list of ids
 * @param userId the id of the user we are trying to remove
 */
function removeId(items: string[], userId: string): string[] {
  return items.filter((item) => item !== userId);
}

/**
 * Adds an id to a list of ids
 * @param items a list of ids
 * @param userId the id of the user we are trying to add
 */
function addId(items: string[], userId: string): string[] {
  return items.includes(userId) ? items : [...items, userId];
}

export async function getUserFollowingInfo(
  viewerUser: string,
  targetUser: string,
): Promise<UserFollowingInfo> {
  const { user: viewer, target } = await getUserPair(viewerUser, targetUser);
  const userRecord = await getFollowingRecord(viewer.userId);
  const targetRecord = await getFollowingRecord(target.userId);
  const followers = await populateFollowers(targetRecord.followers);
  const following = await populateFollowers(targetRecord.following);
  const friends =
    viewer.userId === target.userId
      ? await populateFollowers(
          targetRecord.followers.filter((userId) => targetRecord.following.includes(userId)),
        )
      : undefined;
  return {
    user: await populateSafeUserInfo(target.userId),
    followers,
    following,
    relationship: {
      isSelf: viewer.userId === target.userId,
      isFollowing: userRecord.following.includes(target.userId),
      followsYou: targetRecord.following.includes(viewer.userId),
      isBlocked: userRecord.blocked.includes(target.userId),
    },
    friends,
  };
}

export async function followUser(username: string, targetUser: string): Promise<UserFollowingInfo> {
  const { user, target } = await getUserPair(username, targetUser);
  if (user.userId === target.userId) {
    throw new Error("A User cannot follow themselves");
  }
  const userInfo = await getFollowingRecord(user.userId);
  const targetInfo = await getFollowingRecord(user.userId);
  if (userInfo.blocked.includes(user.userId) || targetInfo.blocked.includes(target.userId)) {
    throw new Error("you cannot follow this user");
  }
  targetInfo.followers = addId(targetInfo.followers, user.userId);
  userInfo.following = addId(userInfo.following, target.userId);
  await saveFollowingRecord(user.userId, userInfo);
  await saveFollowingRecord(target.userId, targetInfo);
  return getUserFollowingInfo(username, targetUser);
}

export async function unFollowUser(
  username: string,
  targetUser: string,
): Promise<UserFollowingInfo> {
  const { user, target } = await getUserPair(username, targetUser);
  const userRecord = await getFollowingRecord(user.userId);
  const targetRecord = await getFollowingRecord(target.userId);
  userRecord.following = removeId(userRecord.following, target.userId);
  targetRecord.followers = removeId(targetRecord.followers, user.userId);
  await saveFollowingRecord(user.userId, userRecord);
  await saveFollowingRecord(target.userId, targetRecord);
  return getUserFollowingInfo(username, targetUser);
}

export async function removeFollower(
  username: string,
  followerUsername: string,
): Promise<UserFollowingInfo> {
  const { user: owner, target: follower } = await getUserPair(username, followerUsername);
  const ownerInfo = await getFollowingRecord(owner.userId);
  const followerInfo = await getFollowingRecord(follower.userId);
  ownerInfo.followers = addId(ownerInfo.followers, follower.userId);
  followerInfo.following = addId(followerInfo.following, owner.userId);
  await saveFollowingRecord(owner.userId, ownerInfo);
  await saveFollowingRecord(follower.userId, followerInfo);
  return getUserFollowingInfo(username, username);
}

export async function blockFollower(
  username: string,
  followerUsername: string,
): Promise<UserFollowingInfo> {
  const { user: owner, target: follower } = await getUserPair(username, followerUsername);
  const ownerRecord = await getFollowingRecord(owner.userId);
  const followerRecord = await getFollowingRecord(follower.userId);
  ownerRecord.followers = removeId(ownerRecord.followers, follower.userId);
  ownerRecord.following = removeId(ownerRecord.following, follower.userId);
  ownerRecord.blocked = addId(ownerRecord.blocked, follower.userId);
  followerRecord.followers = removeId(followerRecord.followers, owner.userId);
  followerRecord.following = removeId(followerRecord.following, owner.userId);
  await saveFollowingRecord(owner.userId, ownerRecord);
  await saveFollowingRecord(follower.userId, followerRecord);
  return getUserFollowingInfo(username, username);
}
