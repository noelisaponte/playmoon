import { verify } from "otplib";
import { AuthRepo, UserRepo } from "../repository.ts";
import type { UserWithId } from "../types.ts";
import type { TokenPair, TotpAuth, UserAuth } from "@gamenite/shared";

/**
 * Retrieves a single user from the database.
 *
 * @param username - The username of the user to find
 * @returns the found user object (without the password) or null
 */
export async function getUserByUsername(username: string): Promise<UserWithId | null> {
  const auth = await AuthRepo.find(username);
  if (!auth) return null;
  return Promise.resolve({ userId: auth.userId, username });
}

/**
 * Retrieves tokens by a userId
 * @param userId the user id to search for
 * @returns the tokens associated with the user, or null if no user with that id exists
 */
export async function getTokensByUserId(userId: string): Promise<Partial<TokenPair> | null> {
  const user = await UserRepo.find(userId);
  if (!user) return null;
  return { accessToken: user.accessToken, refreshToken: user.refreshToken };
}

/**
 * Create or update the authentication information associated with a specific
 * username
 *
 * @param username
 * @param password
 * @param userId the User model connected to this username
 */
export async function updateAuth(username: string, password: string, userId: string) {
  await AuthRepo.set(username, { password, userId: userId });
}

/**
 * Updates the totp secret in the auth model
 * @param username username to update
 * @param totpSecret the secret to user
 */
export async function updateTotp(username: string, totpSecret: string) {
  const auth = await AuthRepo.find(username);
  if (!auth) return;
  await AuthRepo.set(username, { ...auth, totpSecret: totpSecret });
}

/**
 * Takes a username and password, and either returns the corresponding user object
 * (without the password) or null if the username/password combination does not
 * match stored values.
 *
 * @param auth - A user's authentication information (username and password)
 * @returns the corresponding user object (without the password) or null.
 */
export async function checkAuth({ username, password }: UserAuth): Promise<UserWithId | null> {
  const auth = await AuthRepo.find(username);
  if (!auth) return null;
  if (password !== auth.password) return null;
  return Promise.resolve({ username, userId: auth.userId });
}

/**
 * Takes a username and password, and returns the corresponding user
 * (without the password) or an error if the username/password combination
 * doesn't match stored values.
 *
 * @param auth - A user's authentication information (username and password)
 * @returns the corresponding user object (without the password)
 * @throws if the auth information is incorrect
 */
export async function enforceAuth(auth: UserAuth): Promise<UserWithId> {
  const user = await checkAuth(auth);
  if (!user) throw new Error("Invalid auth");
  return user;
}

export async function verifyTOTP(auth: TotpAuth): Promise<boolean> {
  const authObj = await AuthRepo.find(auth.username);
  if (!authObj) return false;

  if (!authObj.totpSecret || !auth.totpCode) return false;
  const verifyTOTP = await verify({ secret: authObj.totpSecret, token: auth.totpCode });

  if (!verifyTOTP.valid) {
    return false;
  }
  return true;
}

export async function checkUserHasTOTPSetup(username: string): Promise<boolean> {
  const authObj = await AuthRepo.find(username);

  return !(!authObj || !authObj.totpSecret); //they haven't set up totp or don't exist
}

export async function getSecretByUsername(username: string): Promise<string | null> {
  const authObj = await AuthRepo.find(username);
  if (!authObj || !authObj.totpSecret) return null;

  return authObj.totpSecret;
}
