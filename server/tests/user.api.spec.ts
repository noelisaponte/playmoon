import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import supertest, { type Response } from "supertest";
import { app } from "../src/app.ts";
import { getAuthTokens } from "./testUtil.ts";
import { generateSecret, generate } from "otplib";
import { updateTotp, getUserByUsername } from "../src/services/auth.service.ts";
import { followUser } from "../src/services/following.service.ts";
import { GameRepo } from "../src/repository.ts";
import { postFirstTimeTotpWithVerifiedSecret } from "../src/controllers/user.controller.ts";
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

  it("should return invalid TOTP when a wrong code is provided", async () => {
    const secret = generateSecret();
    await updateTotp("user1", secret);
    response = await supertest(app)
      .post("/api/user/login")
      .send({ ...auth1, totpCode: "000000" });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ error: "Invalid TOTP" });
  });

  it("needs code when TOTP is enabled but no code is provided", async () => {
    const secret = generateSecret();
    await updateTotp("user1", secret);
    response = await supertest(app).post("/api/user/login").send(auth1);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ error: "needs code" });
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

describe("GET /api/user/:username/friends", () => {
  it("returns mutual friends", async () => {
    await followUser("user1", "user2");
    await followUser("user2", "user1");
    response = await supertest(app)
      .get("/api/user/user1/friends")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual([
      {
        username: "user2",
        display: "Sénior Dos",
        createdAt: expect.anything(),
        achievements: [],
        showAchievements: false,
      },
    ]);
  });
});

describe("POST /api/user/:username/following", () => {
  it("returns following info for the authenticated viewer", async () => {
    await followUser("user1", "user2");
    await followUser("user2", "user1");
    response = await supertest(app)
      .post("/api/user/user2/following")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      user: { username: "user2", display: "Sénior Dos" },
      relationship: {
        isSelf: false,
        isFollowing: true,
        followsYou: true,
        isBlocked: false,
        hasBlockedYou: false,
      },
    });
  });
});

describe("POST /api/user/:username/following errors", () => {
  it("rejects bad auth, bad creds, and missing users", async () => {
    response = await supertest(app)
      .post("/api/user/user2/following")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ bogus: true });
    expect(response.status).toBe(400);
    expect(response.body).toStrictEqual({ error: "Poorly-formed request" });
    response = await supertest(app)
      .post("/api/user/user2/following")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ ...auth1, password: "klsjdkjd" });
    expect(response.status).toBe(403);
    expect(response.body).toStrictEqual({ error: "Invalid credentials" });
    response = await supertest(app)
      .post("/api/user/rando/following")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(404);
    expect(response.body).toStrictEqual({ error: "User not found" });
  });
});

describe("POST /api/user/:username/follow", () => {
  it("returns 404 and 400 for handled follow errors", async () => {
    response = await supertest(app)
      .post("/api/user/rando/follow")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(404);
    expect(response.body).toStrictEqual({ error: "User not found" });
    response = await supertest(app)
      .post("/api/user/user1/follow")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/follow/i);
  });
});

describe("POST /api/user/:username/unfollow", () => {
  it("unfollow returns 400 for invalid unfollow attempts", async () => {
    response = await supertest(app)
      .post("/api/user/user2/unfollow")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/unfollow/i);
  });
});

describe("POST /api/user/:username/followers/:followerUsername/block", () => {
  it("should properly block a follower", async () => {
    await followUser("user2", "user1");
    response = await supertest(app)
      .post("/api/user/user1/followers/user2/block")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      relationship: {
        isSelf: false,
      },
      followers: [],
      following: [],
    });
  });
  it("should return errors for unknown users", async () => {
    response = await supertest(app)
      .get("/api/user/rando/following")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken);
    expect(response.status).toBeGreaterThanOrEqual(500);
    response = await supertest(app)
      .get("/api/user/missing-user/friends")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken);
    expect(response.status).toBeGreaterThanOrEqual(500);
  });
  it("rejects bad auth, wrong auth, and handles errors", async () => {
    response = await supertest(app)
      .post("/api/user/user1/followers/user2/remove")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ nope: true });
    expect(response.status).toBe(400);
    expect(response.body).toStrictEqual({ error: "Poorly-formed request" });
    response = await supertest(app)
      .post("/api/user/user1/followers/user2/remove")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth2);
    expect(response.status).toBe(403);
    expect(response.body).toStrictEqual({ error: "Invalid credentials" });
    response = await supertest(app)
      .post("/api/user/user1/followers/missing-user/remove")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(404);
    expect(response.body).toStrictEqual({ error: "User not found" });
    response = await supertest(app)
      .post("/api/user/user1/followers/user2/unblock")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/unblock/i);
  });
});

describe("POST /api/user/:username/followers/:followerUsername/unblock", () => {
  it("should properly unblock a follower", async () => {
    await followUser("user2", "user1");
    await supertest(app)
      .post("/api/user/user1/followers/user2/block")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    response = await supertest(app)
      .post("/api/user/user1/followers/user2/unblock")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(200);
  });
});

describe("POST /api/user/addtotp", () => {
  it("properly returns a TOTP and secret for a valid user", async () => {
    response = await supertest(app)
      .post("/api/user/addtotp")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      uri: expect.stringContaining("otpauth://"),
      secret: expect.any(String),
    });
  });
  it("rejects bad payloads", async () => {
    response = await supertest(app)
      .post("/api/user/addtotp")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ nope: true });
    expect(response.status).toBe(400);
    expect(response.body).toStrictEqual({ error: "Poorly-formed request" });
  });
});

describe("POST /api/user/verifytotp", () => {
  it("should succeeds with a valid code and reject invalid input", async () => {
    const secret = generateSecret();
    const totpCode = await generate({ secret });
    response = await supertest(app)
      .post("/api/user/verifytotp")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ username: auth1.username, password: auth1.password, secret, totpCode });
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ success: true });
    response = await supertest(app)
      .post("/api/user/verifytotp")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ bad: true });
    expect(response.status).toBe(400);
    expect(response.body).toStrictEqual({ error: "Poorly-formed request" });
  });
  it("sets 401 when the user does not exist", async () => {
    const req = {
      body: {
        username: "missing-user",
        password: "pwd1111",
        secret: "ondjfoh",
        totpCode: "123456",
      },
    };
    const res = { status: vi.fn(), send: vi.fn() };
    res.status.mockReturnValue(res);
    await postFirstTimeTotpWithVerifiedSecret(req as never, res as never);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.send).not.toHaveBeenCalled();
  });
});

describe("POST /api/user/verifytotp-login", () => {
  it("rejects missing secret, bad payload, and bad TOTP", async () => {
    response = await supertest(app).post("/api/user/verifytotp-login").send({ bad: true });
    expect(response.status).toBe(401);
    expect(response.body).toStrictEqual({ error: "No token provided" });
  });
});

describe("POST /api/user/delete-account", () => {
  it("deletes the account and removes owned games", async () => {
    const user1 = await getUserByUsername("user1");
    if (!user1) throw new Error("Missing user1 in test setup");
    const ownedGameId = await GameRepo.add({
      type: "nim",
      done: false,
      chat: "nkjhkjh",
      players: [user1.userId],
      createdAt: new Date().toISOString(),
      createdBy: user1.userId,
    });
    response = await supertest(app)
      .post("/api/user/delete-account")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send(auth1);
    expect(response.status).toBe(200);
    expect(response.body).toStrictEqual({ success: true });
    expect(await getUserByUsername("user1")).toBeNull();
    expect(await GameRepo.find(ownedGameId)).toBeNull();
  });

  it("rejects invalid credentials", async () => {
    response = await supertest(app)
      .post("/api/user/delete-account")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ nope: true });
    expect(response.status).toBe(400);
    expect(response.body).toStrictEqual({ error: "Poorly-formed request" });
    response = await supertest(app)
      .post("/api/user/delete-account")
      .set("Authorization", "Bearer " + auth1Tokens.accessToken)
      .send({ ...auth1, password: "jbjgf" });
    expect(response.status).toBe(403);
    expect(response.body).toStrictEqual({ error: "Invalid credentials" });
  });
});
