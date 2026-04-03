import {
  type UserFollowingInfo,
  type SafeUserAuth,
  type SafeUserInfo,
  withAuth,
  zUserAuth,
  zUserUpdateRequest,
} from "@gamenite/shared";
import {
  createUser,
  getUsersByUsername,
  populateSafeUserInfo,
  createAndStoreSession,
  updateUser,
  invalidateSession,
  updateLoginRequestTimestamps,
  checkIfUserOnCooldown,
} from "../services/user.service.ts";
import {
  followUser,
  unFollowUser,
  blockFollower,
  unblockFollower,
  removeFollower,
  getUserFollowingInfo,
} from "../services/following.service.ts";
import { deleteUserAccount } from "../services/deleteUser.service.ts";
import { type RestAPI } from "../types.ts";
import { z } from "zod";
import { checkAuth, getUserByUsername } from "../services/auth.service.ts";

/**
 * Handles user login by validating credentials.
 * @param req The request containing username and password in the body.
 * @param res The response, either returning the user or an error.
 */
export const postLogin: RestAPI<SafeUserAuth> = async (req, res) => {
  const userAuth = zUserAuth.safeParse(req.body);
  if (!userAuth.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }

  const userOnCooldown = await checkIfUserOnCooldown(userAuth.data.username);
  if (userOnCooldown) {
    res.send({ error: "Too many login attempts. Please try again later (about 5 minutes)." });
    return;
  }

  const user = await checkAuth(userAuth.data);
  if (!user) {
    await updateLoginRequestTimestamps(userAuth.data.username);
    res.send({ error: "Invalid username or password" });
    return;
  }

  const tokens = await createAndStoreSession(user);
  res.send({ ...(await populateSafeUserInfo(user.userId)), ...tokens });
};

/**
 * Handles user logout by invalidating the user's session.
 * @param req The request containing username and password in the body.
 * @param res The response, either confirming logout or returning an error.
 */
export const postLogout: RestAPI<{ success: boolean }> = async (req, res) => {
  const userAuth = zUserAuth.safeParse(req.body);
  if (!userAuth.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }

  const user = await checkAuth(userAuth.data);
  if (!user) {
    res.status(400).send({ error: "Invalid username or password" });
    return;
  }

  await invalidateSession(user.userId);
  res.send({ success: true });
};

/**
 * Update a user's information
 * @param req A request containing a new password
 * @param res The response, either returning the updated user or an error
 */
export const postByUsername: RestAPI<SafeUserInfo, { username: string }> = async (req, res) => {
  const body = withAuth(zUserUpdateRequest).safeParse(req.body);
  if (!body.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }

  const user = await checkAuth(body.data.auth);
  if (!user || user.username !== req.params.username) {
    res.status(403).send({ error: "Invalid credentials" });
    return;
  }

  res.send(await updateUser(req.params.username, body.data.payload));
};

/**
 * Handles the creation of a new user account.
 * @param req The request containing username and password in the body.
 * @param res The response, either returning the created user or an error.
 * @returns A promise resolving to void.
 */
export const postSignup: RestAPI<SafeUserAuth> = async (req, res) => {
  const userAuth = zUserAuth.safeParse(req.body);
  if (!userAuth.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }

  res.send(await createUser(userAuth.data.username, userAuth.data.password, new Date()));
};

/**
 * Retrieves a user by their username.
 * @param req The request containing the username as a route parameter.
 * @param res The response, either returning the user (200) or an error.
 */
export const getByUsername: RestAPI<SafeUserInfo, { username: string }> = async (req, res) => {
  const user = await getUserByUsername(req.params.username);
  if (!user) {
    res.status(404).send({ error: "User not found" });
    return;
  }
  res.send(await populateSafeUserInfo(user.userId));
};

/**
 * Returns the user information for a list of users
 */
export const postList: RestAPI<SafeUserInfo[]> = async (req, res) => {
  const usernames = z.array(z.string()).safeParse(req.body);
  if (!usernames.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }

  let users: SafeUserInfo[];
  try {
    users = await getUsersByUsername(usernames.data);
  } catch {
    res.send({ error: "Usernames do not all exist" });
    return;
  }

  res.send(users);
};

/**
 * Follows or unfollows a user.
 */
async function handleFollowerChange(
  req: Parameters<RestAPI<UserFollowingInfo, { username: string }>>[0],
  res: Parameters<RestAPI<UserFollowingInfo, { username: string }>>[1],
  action: (viewerUsername: string, targetUsername: string) => Promise<UserFollowingInfo>,
) {
  const body = zUserAuth.safeParse(req.body);
  if (!body.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }
  const user = await checkAuth(body.data);
  if (!user) {
    res.status(403).send({ error: "Invalid credentials" });
    return;
  }
  try {
    res.send(await action(user.username, req.params.username));
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message === "User not found" ||
        err.message.startsWith("You cannot") ||
        err.message.startsWith("you cannot") ||
        err.message.includes("unfollow") ||
        err.message.includes("follow themselves"))
    ) {
      res.status(err.message === "User not found" ? 404 : 400).send({ error: err.message });
      return;
    }
    throw err;
  }
}

/**
 * Follows a user using their username
 */
export const postFollowByUsername: RestAPI<UserFollowingInfo, { username: string }> = async (
  req,
  res,
) => handleFollowerChange(req, res, followUser);

/**
 * Unfollows a user using their username
 */
export const postUnFollowByUsername: RestAPI<UserFollowingInfo, { username: string }> = async (
  req,
  res,
) => handleFollowerChange(req, res, unFollowUser);

/**
 * Removes or blocks a follower
 */
async function handleRemoveFollowerChange(
  req: Parameters<RestAPI<UserFollowingInfo, { username: string; followerUsername: string }>>[0],
  res: Parameters<RestAPI<UserFollowingInfo, { username: string; followerUsername: string }>>[1],
  action: (acctOwnerUsername: string, followerUsername: string) => Promise<UserFollowingInfo>,
) {
  const body = zUserAuth.safeParse(req.body);
  if (!body.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }
  const user = await checkAuth(body.data);
  if (!user || user.username !== req.params.username) {
    res.status(403).send({ error: "Invalid credentials" });
    return;
  }
  try {
    res.send(await action(req.params.username, req.params.followerUsername));
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message === "User not found" ||
        err.message.includes("remove them") ||
        err.message.includes("unblock them"))
    ) {
      res.status(err.message === "User not found" ? 404 : 400).send({ error: err.message });
      return;
    }
    throw err;
  }
}

export const getUserSocial: RestAPI<UserFollowingInfo, { username: string }> = async (req, res) => {
  const user = await getUserFollowingInfo(req.params.username, req.params.username);
  if (!user) {
    res.status(404).send({ error: "User not found" });
    return;
  }
  res.send(user);
};

export const postUserSocial: RestAPI<UserFollowingInfo, { username: string }> = async (
  req,
  res,
) => {
  const body = zUserAuth.safeParse(req.body);
  if (!body.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }
  const user = await checkAuth(body.data);
  if (!user) {
    res.status(403).send({ error: "Invalid credentials" });
    return;
  }
  try {
    res.send(await getUserFollowingInfo(user.username, req.params.username));
  } catch (err) {
    if (err instanceof Error && err.message === "User not found") {
      res.status(404).send({ error: err.message });
      return;
    }
    throw err;
  }
};

/**
 * Removes a follower from a user's account
 */
export const postRemoveFollower: RestAPI<
  UserFollowingInfo,
  { username: string; followerUsername: string }
> = async (req, res) => handleRemoveFollowerChange(req, res, removeFollower);

/**
 * Blocks a follower from a user's account
 */
export const postBlockFollower: RestAPI<
  UserFollowingInfo,
  { username: string; followerUsername: string }
> = async (req, res) => handleRemoveFollowerChange(req, res, blockFollower);

export const postUnblockFollower: RestAPI<
  UserFollowingInfo,
  { username: string; followerUsername: string }
> = async (req, res) => handleRemoveFollowerChange(req, res, unblockFollower);

export const postDeleteAccount: RestAPI<{ success: boolean }> = async (req, res) => {
  const body = zUserAuth.safeParse(req.body);
  if (!body.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }

  const user = await checkAuth(body.data);
  if (!user) {
    res.status(403).send({ error: "Invalid credentials" });
    return;
  }

  await deleteUserAccount(user);
  res.send({ success: true });
};
