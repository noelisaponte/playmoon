import type { SafeUserInfo, UserUpdateRequest, SafeUserAuth, TokenPair } from "@gamenite/shared";
import { getUserByUsername, updateAuth } from "./auth.service.ts";
import { UserRepo } from "../repository.ts";
import type { UserWithId } from "../types.ts";
import { SignJWT } from "jose";
import dotenv from "dotenv";
import type { AchievementInfo } from "@gamenite/shared/src/achievement.types.ts";
dotenv.config();

const disallowedUsernames = new Set(["login", "signup", "list"]);

/**
 * Retrieves a single user from the database.
 *
 * @param userId - Valid user id.
 * @returns the found user object (without the password).
 */
export async function populateSafeUserInfo(userId: string): Promise<SafeUserInfo> {
  const record = await UserRepo.get(userId);
  return Promise.resolve({
    username: record.username,
    display: record.display,
    createdAt: new Date(record.createdAt),
    achievements: record.achievements,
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
  });
  await updateAuth(username, password, id);
  const tokens = await createAndStoreSession({ userId: id, username });
  return Promise.resolve({
    username,
    createdAt,
    display: username,
    achievements,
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
  { display, password }: UserUpdateRequest,
): Promise<SafeUserInfo> {
  const user = await getUserByUsername(username);
  if (!user) throw new Error(`No user ${username}`);
  if (password !== undefined) await updateAuth(username, password, user.userId);
  const newUser = await UserRepo.get(user.userId);
  if (display !== undefined) newUser.display = display;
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
    .setExpirationTime("120m")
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
