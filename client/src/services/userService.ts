import type { APIResponse } from "../util/types.ts";
import { api, exceptionToErrorMsg } from "./api.ts";
import type {
  ErrorMsg,
  SafeUserAuth,
  SafeUserInfo,
  TotpAuth,
  TotpUri,
  UserAuth,
  UserUpdateRequest,
  UserFollowingInfo,
} from "@gamenite/shared";

const USER_API_URL = `/api/user`;

/**
 * Sends a POST request to authenticate a user.
 */
export const loginUser = async (auth: UserAuth): APIResponse<SafeUserAuth> => {
  try {
    const res = await api.post<SafeUserAuth | ErrorMsg>(`${USER_API_URL}/login`, auth);
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

/**
 * Sends a POST request to update parts of a user's profile
 */
export const updateUser = async (
  auth: UserAuth,
  updates: UserUpdateRequest,
): APIResponse<SafeUserInfo> => {
  try {
    const res = await api.post<SafeUserInfo | ErrorMsg>(
      `${USER_API_URL}/${auth.username}`,
      {
        auth,
        payload: updates,
      },
      {
        headers: {
          // this is given by axios, so we cannot enforce the eslint rules for that package
          // eslint-disable-next-line @typescript-eslint/naming-convention
          Authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

/**
 * Sends a POST request to create a user
 *
 * @param user - The user credentials (username and password) for login.
 * @returns The authenticated user object, or an error message.
 */
export const signupUser = async (user: UserAuth): APIResponse<SafeUserAuth> => {
  try {
    const res = await api.post<SafeUserAuth | ErrorMsg>(`${USER_API_URL}/signup`, user);
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

/**
 * Sends a GET request for a user's data
 *
 * @param username - The username
 * @returns The user's information, or an error message.
 */
export const getUserById = async (auth: UserAuth, username: string): APIResponse<SafeUserInfo> => {
  try {
    const res = await api.get<SafeUserInfo | ErrorMsg>(`${USER_API_URL}/${username}`, {
      headers: {
        // this is given by axios, so we cannot enforce the eslint rules for that package
        // eslint-disable-next-line @typescript-eslint/naming-convention
        Authorization: "Bearer " + auth.accessToken,
      },
    });
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const logoutUser = async (auth: UserAuth): APIResponse<{ success: boolean }> => {
  try {
    const res = await api.post<{ success: boolean } | ErrorMsg>(
      `${USER_API_URL}/logout`,
      {
        ...auth,
      },
      {
        headers: {
          // this is given by axios, so we cannot enforce the eslint rules for that package
          // eslint-disable-next-line @typescript-eslint/naming-convention
          Authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const addFirstTimeTOTP = async (auth: UserAuth): APIResponse<TotpUri> => {
  try {
    const res = await api.post<TotpUri | ErrorMsg>(
      `${USER_API_URL}/addtotp`,
      {
        ...auth,
      },
      {
        headers: {
          // this is given by axios, so we cannot enforce the eslint rules for that package
          // eslint-disable-next-line @typescript-eslint/naming-convention
          Authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const getUserSocialInfo = async (username: string): APIResponse<UserFollowingInfo> => {
  try {
    const res = await api.get<UserFollowingInfo | ErrorMsg>(
      `${USER_API_URL}/${username}/following`,
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const getUserSocialInfoForViewer = async (
  auth: UserAuth,
  username: string,
): APIResponse<UserFollowingInfo> => {
  try {
    const res = await api.post<UserFollowingInfo | ErrorMsg>(
      `${USER_API_URL}/${username}/following`,
      {
        username: auth.username,
        password: auth.password,
      },
      {
        headers: {
          authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const followUser = async (
  auth: UserAuth,
  username: string,
): APIResponse<UserFollowingInfo> => {
  try {
    const res = await api.post<UserFollowingInfo | ErrorMsg>(
      `${USER_API_URL}/${username}/follow`,
      {
        username: auth.username,
        password: auth.password,
      },
      {
        headers: {
          authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const unfollowUser = async (
  auth: UserAuth,
  username: string,
): APIResponse<UserFollowingInfo> => {
  try {
    const res = await api.post<UserFollowingInfo | ErrorMsg>(
      `${USER_API_URL}/${username}/unfollow`,
      {
        username: auth.username,
        password: auth.password,
      },
      {
        headers: {
          authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const removeFollower = async (
  auth: UserAuth,
  username: string,
  followerUsername: string,
): APIResponse<UserFollowingInfo> => {
  try {
    const res = await api.post<UserFollowingInfo | ErrorMsg>(
      `${USER_API_URL}/${username}/followers/${followerUsername}/remove`,
      {
        username: auth.username,
        password: auth.password,
      },
      {
        headers: {
          authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const verifyFirstTimeTOTP = async (
  userAuth: UserAuth,
  tokenAuth: TotpAuth,
): APIResponse<{ success: boolean }> => {
  try {
    const res = await api.post<{ success: boolean } | ErrorMsg>(
      `${USER_API_URL}/verifytotp`,
      {
        ...tokenAuth,
      },
      {
        headers: {
          // this is given by axios, so we cannot enforce the eslint rules for that package
          // eslint-disable-next-line @typescript-eslint/naming-convention
          Authorization: "Bearer " + userAuth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const blockFollower = async (
  auth: UserAuth,
  username: string,
  followerUsername: string,
): APIResponse<UserFollowingInfo> => {
  try {
    const res = await api.post<UserFollowingInfo | ErrorMsg>(
      `${USER_API_URL}/${username}/followers/${followerUsername}/block`,
      {
        username: auth.username,
        password: auth.password,
      },
      {
        headers: {
          authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const verifyTOTPCode = async (
  userAuth: UserAuth,
  tokenAuth: TotpAuth,
): APIResponse<{ success: boolean }> => {
  try {
    const res = await api.post<{ success: boolean } | ErrorMsg>(
      `${USER_API_URL}/verifytotp-login`,
      {
        ...tokenAuth,
      },
      {
        headers: {
          // this is given by axios, so we cannot enforce the eslint rules for that package
          // eslint-disable-next-line @typescript-eslint/naming-convention
          Authorization: "Bearer " + userAuth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};
export const unblockFollower = async (
  auth: UserAuth,
  username: string,
  followerUsername: string,
): APIResponse<UserFollowingInfo> => {
  try {
    const res = await api.post<UserFollowingInfo | ErrorMsg>(
      `${USER_API_URL}/${username}/followers/${followerUsername}/unblock`,
      {
        username: auth.username,
        password: auth.password,
      },
      {
        headers: {
          authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};

export const deleteAccount = async (auth: UserAuth): APIResponse<{ success: boolean }> => {
  try {
    const res = await api.post<{ success: boolean } | ErrorMsg>(
      `${USER_API_URL}/delete-account`,
      auth,
      {
        headers: {
          // eslint-disable-next-line @typescript-eslint/naming-convention
          Authorization: "Bearer " + auth.accessToken,
        },
      },
    );
    return res.data;
  } catch (error) {
    return exceptionToErrorMsg(error);
  }
};
