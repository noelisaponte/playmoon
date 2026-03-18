import { z } from "zod";

/**
 * Represents a "safe" user object that excludes sensitive information like
 * the password, suitable for exposing to clients,
 * - `username`: unique username of the user
 * - `display`: A display name
 * - `createdAt`: when this when the user registered.
 */
export interface SafeUserInfo {
  username: string;
  display: string;
  createdAt: Date;
}

/**
 * a public user entry shown in follower/following/friend lists
 */
export interface FollowerInfo extends SafeUserInfo {}

/**
 * Relationship between the viewer and a profile owner
 */
export interface FollowState {
  isSelf: boolean;
  isFollowing: boolean;
  followsYou: boolean;
  isBlocked: boolean;
}

/**
 * Following details shown on a user's profile page
 */
export interface UserFollowingInfo {
  user: SafeUserInfo;
  followers: FollowerInfo[];
  following: FollowerInfo[];
  relationship: FollowState;
  isFriend: FollowerInfo[]; 
}

export interface SafeUserAuth extends SafeUserInfo {
  accessToken: string;
  refreshToken: string;
}

/*** TYPES USED IN THE USER API ***/

/**
 * Represents allowed updates to a user.
 */
export type UserUpdateRequest = z.infer<typeof zUserUpdateRequest>;
export const zUserUpdateRequest = z.object({
  password: z.string().optional(),
  display: z.string().optional(),
});


/**
 * Used to get following/profile information for a data
 */
export type FollowingLookupRequest = z.infer<typeof zFollowingLookupRequest>;
export const zFollowingLookupRequest = z.object({});

export type TokenPair = z.infer<typeof zTokenPair>;
export const zTokenPair = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});

