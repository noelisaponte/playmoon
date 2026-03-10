import type { ErrorMsg, GameInfo, GameKey, UserAuth } from "@gamenite/shared";
import { api, exceptionToErrorMsg } from "./api.ts";
import type { APIResponse } from "../util/types.ts";

const GAME_API_URL = `/api/game`;

/**
 * Sends a POST request to create a game
 */
export const createGame = async (auth: UserAuth, gameKey: GameKey): APIResponse<GameInfo> => {
  try {
    const res = await api.post<GameInfo | ErrorMsg>(
      `${GAME_API_URL}/create`,
      {
        auth,
        payload: gameKey,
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
 * Sends a GET request to get a game
 */
export const getGameById = async (auth: UserAuth, gameId: string): APIResponse<GameInfo> => {
  try {
    const res = await api.get<GameInfo | ErrorMsg>(`${GAME_API_URL}/${gameId}`, {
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
 * Sends a GET request for all games
 */
export const gameList = async (auth: UserAuth): APIResponse<GameInfo[]> => {
  try {
    console.log("Fetching game list with auth:", auth);
    const res = await api.get<GameInfo[] | ErrorMsg>(`${GAME_API_URL}/list`, {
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
