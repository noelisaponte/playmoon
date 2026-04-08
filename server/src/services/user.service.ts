import type { SafeUserInfo, UserUpdateRequest, SafeUserAuth, TokenPair } from "@gamenite/shared";
import { getUserByUsername, updateAuth } from "./auth.service.ts";
import { UserRepo } from "../repository.ts";
import type { UserWithId } from "../types.ts";
import { SignJWT } from "jose";
import dotenv from "dotenv";
import type { AchievementInfo } from "@gamenite/shared/src/achievement.types.ts";
dotenv.config();

const disallowedUsernames = new Set(["login", "signup", "list", "logout"]);

export type BotId = "botBlippy" | "botWonky" | "botBloopy";

// for all purposes, the username and the userId are the same for bots
export const botUsers: Record<BotId, SafeUserInfo> = {
  botBlippy: {
    username: "botBlippy",
    display: "Bot Blippy",
    createdAt: new Date(0),
    achievements: [],
    showAchievements: false,
  },
  botWonky: {
    username: "botWonky",
    display: "Bot Wonky",
    createdAt: new Date(0),
    achievements: [],
    showAchievements: false,
  },
  botBloopy: {
    username: "botBloopy",
    display: "Bot Bloopy",
    createdAt: new Date(0),
    achievements: [],
    showAchievements: false,
  },
};

export function isBotId(username: string): username is BotId {
  return username in botUsers;
}

/**
 * Retrieves a single user from the database.
 *
 * @param userId - Valid user id.
 * @returns the found user object (without the password).
 */
export async function populateSafeUserInfo(userId: string): Promise<SafeUserInfo> {
  if (isBotId(userId)) {
    return botUsers[userId];
  }
  const record = await UserRepo.get(userId);
  return Promise.resolve({
    username: record.username,
    display: record.display,
    createdAt: new Date(record.createdAt),
    achievements: record.achievements,
    showAchievements: record.showAchievements,
  });
}

/**
 * Create and store a new user
 *
 * @param newUser - The user object to be saved, containing user details like username, password, etc.
 * @returns Resolves with the saved user object (without the password) or an error message.
 */
export async function createUser(
  username: string,
  password: string,
  createdAt: Date,
  achievements: AchievementInfo[] = [],
  showAchievements: false,
): Promise<SafeUserAuth | { error: string }> {
  if ((await getUserByUsername(username)) !== null) {
    return { error: "User already exists" };
  }
  if (disallowedUsernames.has(username)) {
    return { error: "That is not a permitted username" };
  }
  const id = await UserRepo.add({
    username,
    createdAt: createdAt.toISOString(),
    display: username,
    achievements,
    showAchievements,
    loginRequestTimestamps: [],
  });
  await updateAuth(username, password, id);
  const tokens = await createAndStoreSession({ userId: id, username });
  return Promise.resolve({
    username,
    createdAt,
    display: username,
    achievements,
    showAchievements,
    ...tokens,
  });
}

/**
 * Retrieves a list of usernames from the database
 *
 * @param usernames - A list of usernames
 * @returns the SafeUserInfo objects corresponding to those users
 * @throws if any of the usernames are not valid
 */
export async function getUsersByUsername(usernames: string[]): Promise<SafeUserInfo[]> {
  return Promise.all(
    usernames.map(async (username) => {
      const user = await getUserByUsername(username);
      if (user === null) {
        throw new Error(`No user ${username}`);
      }
      return populateSafeUserInfo(user.userId);
    }),
  );
}

/**
 * Updates user information in the database
 *
 * @param username - A valid username for the user to update
 * @param updates - An object that defines the fields to be updated and their new values
 * @returns the updated user object (without the password)
 * @throws if the username does not exist in the database
 */
export async function updateUser(
  username: string,
  { display, password, showAchievements }: UserUpdateRequest,
): Promise<SafeUserInfo> {
  const user = await getUserByUsername(username);
  if (!user) throw new Error(`No user ${username}`);
  if (password !== undefined) await updateAuth(username, password, user.userId);
  const newUser = await UserRepo.get(user.userId);
  if (display !== undefined) newUser.display = display;
  if (showAchievements !== undefined) newUser.showAchievements = showAchievements;
  await UserRepo.set(user.userId, newUser);
  return populateSafeUserInfo(user.userId);
}

/**
 * Handles user login by validating credentials and creating a session.
 * @param user - The username and id of the user attempting to log in.
 * @returns A promise that resolves to the user's safe information or an error message.
 */

export const createAndStoreSession = async (user: UserWithId): Promise<TokenPair> => {
  const jwtSecret = new TextEncoder().encode(process.env.JWT_SERVER_SECRET);
  const accessToken = await new SignJWT({ user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(jwtSecret);
  const refreshToken = await new SignJWT({ user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(jwtSecret);

  await UserRepo.set(user.userId, {
    ...(await UserRepo.get(user.userId)),
    accessToken: accessToken,
    refreshToken: refreshToken,
    lastActivityAt: new Date().toISOString(),
  });

  return { accessToken, refreshToken };
};

/**
 * Invalidates a session for a user by clearing their access and refresh tokens.
 * @param userId the user's id to clear the session for
 */
export const invalidateSession = async (userId: string): Promise<void> => {
  const user = await UserRepo.get(userId);
  if (!user) throw new Error(`No user with id ${userId}`);
  await UserRepo.set(userId, {
    ...user,
    accessToken: undefined,
    refreshToken: undefined,
  });
};


/**
 * Updates the login request timestamps for a user to the current time.
 * @param username the user to update the timestamps for
 * @returns a promise that resolves when the update is complete
 */
export async function updateLoginRequestTimestamps(username: string) {
  const user = await getUserByUsername(username);
  if (!user) return;
  const userData = await UserRepo.find(user.userId);
  if (!userData) return;
  await UserRepo.set(user.userId, {
    ...userData,
    loginRequestTimestamps: [
      ...userData.loginRequestTimestamps,
      new Date(Date.now()).toISOString(),
    ],
  });
}

/**
 * Checks if a user is on cooldown. This is determined by the number of login attempts in the last 5 minutes, and checking if there are more than 5.
 * @param username the username to check if they are on cooldown
 * @returns a promise with a boolean indicating whether the user is on cooldown or not
 */
export async function checkIfUserOnCooldown(username: string): Promise<boolean> {
  const user = await getUserByUsername(username);
  if (!user) return false;
  const userData = await UserRepo.find(user.userId);
  if (!userData) return false;
  const now = Date.now();
  const recentAttempts = (
    Array.isArray(userData.loginRequestTimestamps) ? (userData.loginRequestTimestamps ?? []) : []
  ).filter((timestamp) => now - new Date(timestamp).getTime() < 5 * 60 * 1000);
  return recentAttempts.length >= 5;
}
