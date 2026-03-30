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
export async function saveFollowingRecord(userId: string, record: FollowingRecord): Promise<void> {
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
 * Returns the users who are mutual follows for a given following record
 * A friend is someone who the user follows and who also follows the user
 * @param record the following record to inspect
 */
async function populateFriends(record: FollowingRecord): Promise<SafeUserInfo[]> {
  return populateFollowers(record.following.filter((userId) => record.followers.includes(userId)));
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

/**
 * Returns the friends for a given user
 * @param username the username of the user whose friends are being requested
 */
export async function getFriends(username: string): Promise<SafeUserInfo[]> {
  const user = await getUserByUsername(username);
  if (!user) {
    throw new Error("User not found");
  }
  const userRecord = await getFollowingRecord(user.userId);
  return populateFriends(userRecord);
}

/**
 * Returns the following information of a user and the relationship of that user
 * to a target user. Includes the user's following, followers, their relationship
 *  to the target user and their friends.
 * @param viewerUser the username of the main user
 * @param targetUser the username of the user that the main user has a
 * relationship to
 */
export async function getUserFollowingInfo(
  viewerUser: string,
  targetUser: string,
): Promise<UserFollowingInfo> {
  const { user: viewer, target } = await getUserPair(viewerUser, targetUser);
  const userRecord = await getFollowingRecord(viewer.userId);
  const targetRecord = await getFollowingRecord(target.userId);
  const followers = await populateFollowers(targetRecord.followers);
  const following = await populateFollowers(targetRecord.following);
  const friends = viewer.userId === target.userId ? await populateFriends(targetRecord) : undefined;
  const blocked =
    viewer.userId === target.userId ? await populateFollowers(targetRecord.blocked) : undefined;
  return {
    user: await populateSafeUserInfo(target.userId),
    followers,
    following,
    blocked,
    relationship: {
      isSelf: viewer.userId === target.userId,
      isFollowing: userRecord.following.includes(target.userId),
      followsYou: targetRecord.following.includes(viewer.userId),
      isBlocked: userRecord.blocked.includes(target.userId),
      hasBlockedYou: targetRecord.blocked.includes(viewer.userId),
    },
    friends,
  };
}

/**
 * Follows a target user by adding their id to the user's following list
 * @param username the username of the user following the target user
 * @param targetUser the target user being followed
 */
export async function followUser(username: string, targetUser: string): Promise<UserFollowingInfo> {
  const { user, target } = await getUserPair(username, targetUser);
  if (user.userId === target.userId) {
    throw new Error("A User cannot follow themselves");
  }
  const userInfo = await getFollowingRecord(user.userId);
  const targetInfo = await getFollowingRecord(target.userId);
  if (userInfo.blocked.includes(target.userId) || targetInfo.blocked.includes(user.userId)) {
    throw new Error("you cannot follow this user");
  }
  targetInfo.followers = addId(targetInfo.followers, user.userId);
  userInfo.following = addId(userInfo.following, target.userId);
  await saveFollowingRecord(user.userId, userInfo);
  await saveFollowingRecord(target.userId, targetInfo);
  return getUserFollowingInfo(username, targetUser);
}

/**
 * Unfollows a follower by removing their id from the user's followers list and removing
 * the user's id from the follower's following list
 * @param username the username of the user trying to unfollow the target user
 * @param targetUser the user being unfollowed
 */
export async function unFollowUser(
  username: string,
  targetUser: string,
): Promise<UserFollowingInfo> {
  const { user, target } = await getUserPair(username, targetUser);
  const userRecord = await getFollowingRecord(user.userId);
  const targetRecord = await getFollowingRecord(target.userId);
  if (!userRecord.following.includes(target.userId)) {
    throw new Error("you have to follow someone first to unfollow them");
  }
  userRecord.following = removeId(userRecord.following, target.userId);
  targetRecord.followers = removeId(targetRecord.followers, user.userId);
  await saveFollowingRecord(user.userId, userRecord);
  await saveFollowingRecord(target.userId, targetRecord);
  return getUserFollowingInfo(username, targetUser);
}

/**
 * Removes a follower by removing their id from the user's followers list and removing
 * the user's id from the follower's following list
 * @param username the username of the user that wants to remove a follower
 * @param followerUsername the follower's username
 */
export async function removeFollower(
  username: string,
  followerUsername: string,
): Promise<UserFollowingInfo> {
  const { user: owner, target: follower } = await getUserPair(username, followerUsername);
  const ownerInfo = await getFollowingRecord(owner.userId);
  const followerInfo = await getFollowingRecord(follower.userId);
  if (!ownerInfo.followers.includes(follower.userId)) {
    throw new Error("you have to have a follower first to remove them");
  }
  ownerInfo.followers = removeId(ownerInfo.followers, follower.userId);
  followerInfo.following = removeId(followerInfo.following, owner.userId);
  await saveFollowingRecord(owner.userId, ownerInfo);
  await saveFollowingRecord(follower.userId, followerInfo);
  return getUserFollowingInfo(username, username);
}

/**
 * Blocks a follower by removing their id from the user's followers list, removing
 * the user's id from the follower's following list and adding their id to the
 * user's blocked list
 * @param username the user trying to block the follower
 * @param followerUsername the username of the follower being blocked
 */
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
  return getUserFollowingInfo(username, followerUsername);
}

/**
 * Unblocks a user by removing their id from the owner's blocked list
 * @param username the user removing someone from their blocked list
 * @param blockedUsername the username being unblocked
 */
export async function unblockFollower(
  username: string,
  blockedUsername: string,
): Promise<UserFollowingInfo> {
  const { user: owner, target: blockedUser } = await getUserPair(username, blockedUsername);
  const ownerRecord = await getFollowingRecord(owner.userId);
  if (!ownerRecord.blocked.includes(blockedUser.userId)) {
    throw new Error("you have to block someone first to unblock them");
  }
  ownerRecord.blocked = removeId(ownerRecord.blocked, blockedUser.userId);
  await saveFollowingRecord(owner.userId, ownerRecord);
  return getUserFollowingInfo(username, blockedUsername);
}

/**
 * Returns true if two users follow each other
 * @param username the first user
 * @param otherUser the second user
 * @returns true if both users follow each other
 */
export async function isFriend(username: string, otherUser: string): Promise<boolean> {
  const { user: owner, target: other } = await getUserPair(username, otherUser);
  const userRecord = await getFollowingRecord(owner.userId);
  const otherUserRecord = await getFollowingRecord(other.userId);
  if (
    userRecord.following.includes(other.userId) &&
    otherUserRecord.following.includes(owner.userId)
  ) {
    return true;
  }
  return false;
}
