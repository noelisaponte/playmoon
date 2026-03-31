import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import supertest, { type Response } from "supertest";
import { app } from "../src/app.ts";
import { getAuthTokens } from "./testUtil.ts";
import "./setup.ts";

let response: Response;
const auth1 = { username: "user1", password: "pwd1111" };
const user1 = { username: "user1", display: "Yāo", achievements: [], showAchievements: false };
const auth2 = { username: "user2", password: "pwd2222" };
const user2 = {
  username: "user2",
  display: "Sénior Dos",
  achievements: [],
  showAchievements: false,
};

let auth1Tokens: { accessToken: string; refreshToken: string };
let auth2Tokens: { accessToken: string; refreshToken: string };

beforeEach(async () => {
  auth1Tokens = await getAuthTokens(auth1.username, auth1.password);
  auth2Tokens = await getAuthTokens(auth2.username, auth2.password);
});

describe("GET /api/user/:id", () => {
  it("should 404 for nonexistent users", async () => {
    response = await supertest(app)
      .get(`/api/user/${randomUUID().toString()}`)
      .set("Authorization", "Bearer " + auth1Tokens.accessToken);
    expect(response.status).toBe(404);
    expect(response.body).toStrictEqual({ error: "User not found" });
  });

  it("should return existing users", async () => {
    response = await supertest(app)
      .get(`/api/user/user1`)
      .set("Authorization", "Bearer " + auth1Tokens.accessToken);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      ...user1,
      createdAt: expect.anything(),
      achievements: [],
      showAchievements: false,
    });

    response = await supertest(app)
      .get(`/api/user/user2`)
      .set("Authorization", "Bearer " + auth1Tokens.accessToken);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ ...user2, createdAt: expect.anything() });
  });
});

describe("POST /api/user/login", () => {
  it("should return 400 on ill-formed payload", async () => {
    response = await supertest(app)
      .post("/api/user/login")
      .send({ ...auth1, password: 3 });
    expect(response.status).toBe(400);
  });

  it("should return the same response if user does not exist or if user exists and password is wrong", async () => {
    const expectedResponse = { error: "Invalid username or password" };

    // Incorrect password for existing user
    response = await supertest(app)
      .post("/api/user/login")
      .send({ ...auth1, password: "no" });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual(expectedResponse);

    // Nonexistent username
    response = await supertest(app)
      .post("/api/user/login")
      .send({ ...auth1, username: randomUUID().toString() });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual(expectedResponse);
  });

  it("should accept a correct username/password combination", async () => {
    response = await supertest(app).post("/api/user/login").send(auth1);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      ...user1,
      achievements: [],
      showAchievements: false,
      createdAt: expect.anything(),
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    });
  });

  it("should say that there are too many login attempts after 5 failed logins", async () => {
    const expectedResponse = {
      error: "Too many login attempts. Please try again later (about 5 minutes).",
    };

    for (let i = 0; i < 5; i++) {
      response = await supertest(app)
        .post("/api/user/login")
        .send({ ...auth1, password: "wrong" });
      expect(response.status).toBe(200);
      expect(response.body).toStrictEqual({ error: "Invalid username or password" });
    }
    response = await supertest(app)
      .post("/api/user/login")
      .send({ ...auth1, password: "wrong" });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual(expectedResponse);
  });
});

describe("POST /api/user/logout", () => {
  it("should return 403 if not given a valid token", async () => {
    response = await supertest(app)
      .post("/api/user/logout")
      .set("Authorization", "Bearer invalid_token")
      .send(auth1);
    expect(response.status).toBe(403);
  });

  it("should return 400 if no body is provided", async () => {
    response = await supertest(app)
      .post("/api/user/logout")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken);
    expect(response.status).toBe(400);
  });

  it("should return 400 if the body is ill-formed", async () => {
    response = await supertest(app)
      .post("/api/user/logout")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ rahh: "something" });
    expect(response.status).toBe(400);
  });

  it("should succeed with a valid token", async () => {
    response = await supertest(app)
      .post("/api/user/logout")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(200);
  });

  it("should return 403 if the token has already been used to log out", async () => {
    await supertest(app)
      .post("/api/user/logout")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);

    response = await supertest(app)
      .post("/api/user/logout")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(403);
  });

  it("should return 401 if Authorization header is missing", async () => {
    response = await supertest(app).post("/api/user/logout").send(auth1);
    expect(response.status).toBe(401);
  });

  it("should allow other users to log out independently", async () => {
    response = await supertest(app)
      .post("/api/user/logout")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(200);

    response = await supertest(app)
      .post("/api/user/logout")
      .set("Authorization", "Bearer " + auth2Tokens.accessToken)
      .send(auth2);
    expect(response.status).toBe(200);
  });

  it("should return 400 if the user doesn't exist", async () => {
    response = await supertest(app)
      .post("/api/user/logout")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ ...auth1, username: randomUUID().toString() });
    expect(response.status).toBe(400);
  });
});

describe("POST/api/user/:username", () => {
  it("should return 400 on ill-formed payloads", async () => {
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ auth: auth1, payload: 4 });
    expect(response.status).toBe(400);
  });

  it("should reject invalid authorization", async () => {
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ auth: { ...auth1, password: "wrong" }, payload: { display: "New User 1 Display?" } });
    expect(response.status).toBe(403);
  });

  it("requires the authorization to match the route", async () => {
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth2Tokens.accessToken)
      .send({ auth: auth2, payload: { display: "New User 1 Display!" } });
    expect(response.status).toBe(403);
  });

  it("should update individual parts of a user correctly", async () => {
    // Change the username
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ auth: auth1, payload: { display: "New User 1 Display" } });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      ...user1,
      display: "New User 1 Display",
      createdAt: expect.anything(),
    });

    // We have changed the username, which should be reflected
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ auth: auth1, payload: { display: "New User 1 Display" } });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      ...user1,
      display: "New User 1 Display",
      createdAt: expect.anything(),
    });

    // Show achievements
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ auth: auth1, payload: { showAchievements: true } });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      ...user1,
      showAchievements: true,
      display: "New User 1 Display",
      createdAt: expect.anything(),
    });

    // We have changed the decision to show achievements, which should be reflected
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ auth: auth1, payload: { showAchievements: true } });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      ...user1,
      showAchievements: true,
      display: "New User 1 Display",
      createdAt: expect.anything(),
    });

    // Change the password
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ auth: auth1, payload: { password: "new_password_1" } });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      ...user1,
      display: "New User 1 Display",
      showAchievements: true,
      createdAt: expect.anything(),
    });

    // We have changed the password, so auth shouldn't work
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ auth: auth1, payload: { password: "new_password_1" } });
    expect(response.status).toBe(403);

    // But the new password should allow changes
    response = await supertest(app)
      .post("/api/user/user1")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({
        auth: { ...auth1, password: "new_password_1" },
        payload: { display: "Newer User 1 Display" },
      });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({
      ...user1,
      display: "Newer User 1 Display",
      showAchievements: true,
      createdAt: expect.anything(),
    });
  });
});

describe("POST /api/user/signup", () => {
  const password = "pwd";

  it("should create a user given valid arguments", async () => {
    const username = randomUUID().toString();
    response = await supertest(app).post("/api/user/signup").send({ username, password });
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^application.json/);
    expect(response.body).toStrictEqual({
      username,
      display: username,
      achievements: [],
      showAchievements: false,
      createdAt: expect.anything(),
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    });
  });

  it("should return 400 on ill-formed payload", async () => {
    const username = randomUUID().toString();
    response = await supertest(app).post("/api/user/signup").send({ username });
    expect(response.status).toBe(400);
  });

  it("should return error if trying to make an existing user", async () => {
    const username = randomUUID().toString();
    response = await supertest(app).post("/api/user/signup").send({ username, password });
    expect(response.status).toBe(200);
    response = await supertest(app).post("/api/user/signup").send({ username, password });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ error: "User already exists" });
  });

  it("should not allow a username that conflicts with created paths", async () => {
    const expectedResponse = { error: "That is not a permitted username" };

    response = await supertest(app).post("/api/user/signup").send({ username: "signup", password });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual(expectedResponse);

    response = await supertest(app).post("/api/user/signup").send({ username: "login", password });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual(expectedResponse);
  });
});

describe("POST /api/user/list", () => {
  it("should return 400 on ill-formed payload", async () => {
    response = await supertest(app)
      .post("/api/user/list")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(400);
  });

  it("should indicate an error if usernames do not exist", async () => {
    response = await supertest(app)
      .post("/api/user/list")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(["user1", randomUUID().toString()]);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ error: "Usernames do not all exist" });
  });

  it("accepts the empty list", async () => {
    response = await supertest(app)
      .post("/api/user/list")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send([]);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual([]);
  });

  it("accepts valid usernames and returns appropriate responses", async () => {
    response = await supertest(app)
      .post("/api/user/list")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(["user2", "user1"]);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual([
      { ...user2, createdAt: expect.anything() },
      { ...user1, createdAt: expect.anything() },
    ]);
  });

  it("accepts duplicates and returns users in the order provided", async () => {
    response = await supertest(app)
      .post("/api/user/list")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(["user1", "user2", "user1"]);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual([
      { ...user1, createdAt: expect.anything() },
      { ...user2, createdAt: expect.anything() },
      { ...user1, createdAt: expect.anything() },
    ]);
  });
});
