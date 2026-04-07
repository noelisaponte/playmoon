import { describe, it, expect } from "vitest";
import { getAuthTokens } from "./testUtil.ts";
import "./setup.ts";

describe("getAuthTokens", () => {
  it("should return access and refresh tokens for a valid user", async () => {
    const tokens = await getAuthTokens("user0", "pwd0000");

    expect(tokens).toHaveProperty("accessToken");
    expect(tokens).toHaveProperty("refreshToken");
    expect(typeof tokens.accessToken).toBe("string");
    expect(typeof tokens.refreshToken).toBe("string");
    expect(tokens.accessToken.length).toBeGreaterThan(0);
    expect(tokens.refreshToken.length).toBeGreaterThan(0);
  });

  it("should return different tokens for different users", async () => {
    const tokens0 = await getAuthTokens("user0", "pwd0000");
    const tokens1 = await getAuthTokens("user1", "pwd1111");

    expect(tokens0.accessToken).not.toBe(tokens1.accessToken);
    expect(tokens0.refreshToken).not.toBe(tokens1.refreshToken);
  });

  it("should return valid JWT-shaped tokens", async () => {
    const tokens = await getAuthTokens("user0", "pwd0000");

    expect(tokens.accessToken.split(".")).toHaveLength(3);
    expect(tokens.refreshToken.split(".")).toHaveLength(3);
  });

  it("should return undefined tokens for an incorrect password", async () => {
    const tokens = await getAuthTokens("user0", "wrongpassword");

    expect(tokens.accessToken).toBeUndefined();
    expect(tokens.refreshToken).toBeUndefined();
  });

  it("should return undefined tokens for a nonexistent user", async () => {
    const tokens = await getAuthTokens("nonexistent_user_12345", "anypassword");

    expect(tokens.accessToken).toBeUndefined();
    expect(tokens.refreshToken).toBeUndefined();
  });

  it("should throw when the server returns a non-200 status", async () => {
    await expect(
      getAuthTokens(undefined as unknown as string, undefined as unknown as string),
    ).rejects.toThrow("Failed to log in");
  });
});
