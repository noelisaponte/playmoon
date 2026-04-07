import { afterEach, describe, expect, it, vi } from "vitest";
import supertest from "supertest";
import express, { type Request, type Response } from "express";
import { authenticateJWT } from "../src/middleware.ts";
import * as authService from "../src/services/auth.service.ts";
import { getAuthTokens } from "./testUtil.ts";

// Minimal Express app that mounts the middleware on a single test route.
// Tests never touch the real app's routes — only the middleware logic.
const testApp = express();
testApp.get("/protected", authenticateJWT, (_req: Request, res: Response) => {
  res.json({ ok: true });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("authenticateJWT", () => {
  // ── token extraction ──────────────────────────────────────────────────────

  it("returns 401 when the Authorization header is absent", async () => {
    const res = await supertest(testApp).get("/protected");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("No token provided");
  });

  it("returns 401 when the Authorization header has no token after 'Bearer'", async () => {
    // "Bearer" with no trailing space + token → split(" ")[1] is undefined
    const res = await supertest(testApp).get("/protected").set("Authorization", "Bearer");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("No token provided");
  });

  // ── catch branch ──────────────────────────────────────────────────────────

  it("returns 403 when the JWT is malformed (jwtVerify throws)", async () => {
    const res = await supertest(testApp)
      .get("/protected")
      .set("Authorization", "Bearer this.is.not.a.valid.jwt");
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("Invalid token");
  });

  // ── !tokens branch ────────────────────────────────────────────────────────

  it("returns 403 when getTokensByUserId returns null", async () => {
    const { accessToken } = await getAuthTokens("user1", "pwd1111");
    vi.spyOn(authService, "getTokensByUserId").mockResolvedValueOnce(null);

    const res = await supertest(testApp)
      .get("/protected")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("Invalid token");
  });

  // ── token mismatch branch ─────────────────────────────────────────────────

  it("returns 403 when the stored accessToken does not match the request token", async () => {
    const { accessToken } = await getAuthTokens("user1", "pwd1111");
    vi.spyOn(authService, "getTokensByUserId").mockResolvedValueOnce({
      accessToken: "a-different-token",
    });

    const res = await supertest(testApp)
      .get("/protected")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("Invalid token");
  });

  // ── happy path ────────────────────────────────────────────────────────────

  it("calls next() and returns 200 when the token is valid and matches", async () => {
    const { accessToken } = await getAuthTokens("user1", "pwd1111");

    const res = await supertest(testApp)
      .get("/protected")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
