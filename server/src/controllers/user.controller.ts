import {
  type SafeUserAuth,
  type SafeUserInfo,
  type TotpUri,
  withAuth,
  zTotpAuth,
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
} from "../services/user.service.ts";
import { type RestAPI } from "../types.ts";
import { z } from "zod";
import {
  checkAuth,
  getUserByUsername,
  updateTotp,
  checkUserHasTOTPSetup,
  getSecretByUsername,
  verifyTOTP,
} from "../services/auth.service.ts";
import { generateSecret, verify, generateURI } from "otplib";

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

  const user = await checkAuth(userAuth.data);
  if (!user) {
    res.send({ error: "Invalid username or password" });
    return;
  }

  const totpSetUp = await checkUserHasTOTPSetup(userAuth.data.username);

  if (totpSetUp) {
    if (!userAuth.data.totpCode) {
      res.send({ error: "needs code" });
      return;
    }
    const validTOTP = await verifyTOTP(userAuth.data);

    if (!validTOTP) {
      res.send({ error: "Invalid TOTP" });
      return;
    }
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

export const postFirstTimeTotp: RestAPI<TotpUri | { error: string }> = async (req, res) => {
  const userAuth = zUserAuth.safeParse(req.body);
  if (!userAuth.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }
  const user = await getUserByUsername(userAuth.data.username);

  const secret = generateSecret();
  const uri = generateURI({
    issuer: "gamenite",
    label: `${user?.username} at gamenite`,
    secret,
  });

  res.send({ uri, secret });
};

export const postFirstTimeTotpWithVerifiedSecret: RestAPI<
  { success: boolean } | { error: string }
> = async (req, res) => {
  const totpAuth = zTotpAuth.safeParse(req.body);
  if (!totpAuth.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }
  const user = await getUserByUsername(totpAuth.data.username);
  if (!user || !totpAuth.data.secret || !totpAuth.data.totpCode) {
    res.status(401);
    return;
  }

  const verifyObj = await verify({ secret: totpAuth.data.secret, token: totpAuth.data.totpCode });

  if (verifyObj.valid) {
    await updateTotp(user.username, totpAuth.data.secret);
    res.send({ success: true });
  } else {
    res.status(401).send({ error: "bad secret or totp" });
  }
};

export const postTotpLogin: RestAPI<{ success: boolean } | { error: string }> = async (
  req,
  res,
) => {
  const totpAuth = zTotpAuth.safeParse(req.body);
  if (!totpAuth.success) {
    res.status(400).send({ error: "Poorly-formed request" });
    return;
  }
  const user = await getUserByUsername(totpAuth.data.username);
  if (!user || !totpAuth.data.totpCode) {
    res.status(401);
    return;
  }

  const secret = await getSecretByUsername(totpAuth.data.username);

  if (!secret) {
    res.status(401);
    return;
  }

  const verifyObj = await verify({ secret: secret, token: totpAuth.data.totpCode });

  if (verifyObj.valid) {
    res.send({ success: true });
  } else {
    res.status(401).send({ error: "bad totp" });
  }
};
