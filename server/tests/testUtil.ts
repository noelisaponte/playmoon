import supertest, { type Response } from "supertest";
import { app } from "../src/app.ts";

export const getAuthTokens = async (username: string, password: string) => {
  const response: Response = await supertest(app)
    .post("/api/user/login")
    .send({ username, password });
  if (response.status !== 200) {
    throw new Error(`Failed to log in user ${username}`);
  }
  if (response.body?.accessToken === null || response.body?.refreshToken === null) {
    throw new Error(`Response missing tokens for user ${username}`);
  }
  return {
    accessToken: response.body?.accessToken as string,
    refreshToken: response.body?.refreshToken as string,
  };
};
