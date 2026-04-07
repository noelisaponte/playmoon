import { z } from "zod";
import type { AchievementInfo } from "./achievement.types.ts";

/**
 * Represents a "safe" user object that excludes sensitive information like
 * the password, suitable for exposing to clients,
 * - `username`: unique username of the user
 * - `display`: A display name
 * - `createdAt`: when this when the user registered.
 * - 'achievements': how many achievements this user has
 * - 'showAchievements' : user wants to show achievements (or not)
 */
export interface SafeUserInfo {
  achievements: AchievementInfo[];
  createdAt: Date;
  display: string;
  showAchievements: boolean;
  username: string;
}

/**
 * Relationship between the viewer and a profile owner
 */
export interface FollowState {
  isSelf: boolean;
  isFollowing: boolean;
  followsYou: boolean;
  isBlocked: boolean;
  hasBlockedYou: boolean;
}

/**
 * Following details shown on a user's profile page
 */
export interface UserFollowingInfo {
  user: SafeUserInfo;
  followers: SafeUserInfo[];
  following: SafeUserInfo[];
  blocked?: SafeUserInfo[];
  relationship: FollowState;
  friends?: SafeUserInfo[];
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
  showAchievements: z.boolean().optional(),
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

export interface TotpUri {
  uri: string;
  secret: string;
}
