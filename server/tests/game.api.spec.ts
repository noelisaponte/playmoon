import { describe, expect, it, beforeEach } from "vitest";
import supertest, { type Response } from "supertest";
import { app } from "../src/app.ts";
import { randomUUID } from "crypto";
import { getAuthTokens } from "./testUtil.ts";

let response: Response;

const auth3 = { username: "user3", password: "pwd3333" };
const auth2 = { username: "user2", password: "pwd2222" };
const authBad = { username: "user3", password: "user3" };

let auth3Tokens: { accessToken: string; refreshToken: string };
let auth2Tokens: { accessToken: string; refreshToken: string };

beforeEach(async () => {
  auth3Tokens = await getAuthTokens(auth3.username, auth3.password);
  auth2Tokens = await getAuthTokens(auth2.username, auth2.password);
});

describe("POST /api/game/create", () => {
  it("should return 400 on ill-formed payload or invalid game key", async () => {
    response = await supertest(app)
      .post(`/api/game/create`)
      .set("Authorization", "Bearer " + auth3Tokens.accessToken)
      .send({
        auth: auth3,
        payload: 9,
      });
    expect(response.status).toBe(400);

    response = await supertest(app)
      .post(`/api/game/create`)
      .set("Authorization", "Bearer " + auth3Tokens.accessToken)
      .send({ auth: auth3, payload: "gameThatDoesNotExist" });
    expect(response.status).toBe(400);
  });

  it("should return 403 with bad auth", async () => {
    response = await supertest(app)
      .post(`/api/game/create`)
      .set("Authorization", "Bearer blahh")
      .send({ auth: authBad, payload: "nim" });
    expect(response.status).toBe(403);
  });

  it("should succeed when asked to create a game of nim", async () => {
    response = await supertest(app)
      .post(`/api/game/create`)
      .set("Authorization", "Bearer " + auth3Tokens.accessToken)
      .send({
        auth: auth3,
        payload: { type: "nim", isPrivate: false },
      });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      gameId: expect.anything(),
      chat: expect.anything(),
      type: "nim",
      status: "waiting",
      createdBy: {
        username: "user3",
        display: "Frau Drei",
        achievements: [],
        createdAt: expect.anything(),
        showAchievements: false,
      },
      createdAt: expect.anything(),
      isPrivate: false,
      minPlayers: 2,
      players: [
        {
          username: "user3",
          display: "Frau Drei",
          achievements: [],
          createdAt: expect.anything(),
          showAchievements: false,
        },
      ],
    });
  });
});

describe("GET /api/game/:id", () => {
  it("should 404 given a nonexistent id", async () => {
    response = await supertest(app)
      .get(`/api/game/${randomUUID().toString()}`)
      .set("Authorization", "Bearer " + auth3Tokens.accessToken);
    expect(response.status).toBe(404);
  });

  it("should succeed if a created game is requested", async () => {
    response = await supertest(app)
      .post(`/api/game/create`)
      .set("Authorization", "Bearer " + auth3Tokens.accessToken)
      .send({
        auth: auth3,
        payload: { type: "nim", isPrivate: false },
      });
    expect(response.status).toBe(200);
    const gameInfo = response.body;

    response = await supertest(app)
      .get(`/api/game/${gameInfo.gameId}`)
      .set("Authorization", "Bearer " + auth3Tokens.accessToken);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual(gameInfo);
  });
});

describe("GET /api/game/list", () => {
  it("should return created games in reverse chronological order", async () => {
    response = await supertest(app)
      .get(`/api/game/list`)
      .set("Authorization", "Bearer " + auth3Tokens.accessToken);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject([
      {
        type: "nim",
        status: "waiting",
        players: [{ username: "user1" }],
      },
      {
        type: "guess",
        status: "active",
        players: [
          { username: "user1" },
          { username: "user0" },
          { username: "user3" },
          { username: "user2" },
        ],
      },
      {
        type: "nim",
        status: "done",
        createdAt: new Date("2025-04-21").toISOString(),
        players: [{ username: "user2" }, { username: "user3" }],
      },
    ]);
  });
});

it("should hide private games from uninvited users", async () => {
  response = await supertest(app)
    .post(`/api/game/create`)
    .set("Authorization", "Bearer " + auth3Tokens.accessToken)
    .send({
      auth: auth3,
      payload: { type: "nim", isPrivate: true },
    });
  expect(response.status).toBe(200);
  const privateGame = response.body;
  response = await supertest(app)
    .get(`/api/game/list`)
    .set("Authorization", "Bearer " + auth2Tokens.accessToken);
  expect(response.status).toBe(200);
  response = await supertest(app)
    .get(`/api/game/${privateGame.gameId}`)
    .set("Authorization", "Bearer " + auth2Tokens.accessToken);
  expect(response.status).toBe(404);
});

describe("POST /api/game/:id/invite", () => {
  it("should let invited users see a private game", async () => {
    response = await supertest(app)
      .post(`/api/game/create`)
      .set("Authorization", "Bearer " + auth3Tokens.accessToken)
      .send({
        auth: auth3,
        payload: { type: "nim", isPrivate: true },
      });
    expect(response.status).toBe(200);
    const privateGame = response.body;

    response = await supertest(app)
      .post(`/api/game/${privateGame.gameId}/invite`)
      .set("Authorization", "Bearer " + auth3Tokens.accessToken)
      .send({
        auth: auth3,
        payload: { username: auth2.username },
      });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ success: true });
  });
});
