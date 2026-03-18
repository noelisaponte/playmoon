import type { APIResponse } from "../util/types.ts";
import { api, exceptionToErrorMsg } from "./api.ts";
import type {
  CreateThreadMessage,
  ErrorMsg,
  ThreadInfo,
  ThreadSummary,
  UserAuth,
} from "@gamenite/shared";

const THREAD_API_URL = `/api/thread`;

/**
 * Sends a GET request to get all threads
 */
export const threadList = async (auth: UserAuth): APIResponse<ThreadSummary[]> => {
  try {
    const res = await api.get<ThreadSummary[] | ErrorMsg>(`${THREAD_API_URL}/list`, {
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

/**
 * Sends a GET request to get an individual thread
 */
export const threadInfo = async (auth: UserAuth, id: string): APIResponse<ThreadInfo> => {
  try {
    const res = await api.get<ThreadInfo | ErrorMsg>(`${THREAD_API_URL}/${id}`, {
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

/**
 * Sends a POST request to add a comment to a thread
 */
export const addCommentToThread = async (
  auth: UserAuth,
  id: string,
  payload: string,
): APIResponse<ThreadInfo> => {
  try {
    const res = await api.post<ThreadInfo | ErrorMsg>(
      `${THREAD_API_URL}/${id}/comment`,
      {
        auth,
        payload,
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
 * Sends a POST request to create a new thread
 */
export const createThread = async (
  auth: UserAuth,
  payload: CreateThreadMessage,
): APIResponse<ThreadInfo> => {
  try {
    const res = await api.post<ThreadInfo | ErrorMsg>(
      `${THREAD_API_URL}/create`,
      {
        auth,
        payload,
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
