import { z } from "zod";
import type { AchievementInfo } from "./achievement.types.ts";

/**
 * Represents a "safe" user object that excludes sensitive information like
 * the password, suitable for exposing to clients,
 * - `username`: unique username of the user
 * - `display`: A display name
 * - `createdAt`: when this when the user registered.
 *  - 'achievements': how many achievements this user has
 */
export interface SafeUserInfo {
  username: string;
  display: string;
  createdAt: Date;
  achievements: AchievementInfo[];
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

export type TokenPair = z.infer<typeof zTokenPair>;
export const zTokenPair = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});
