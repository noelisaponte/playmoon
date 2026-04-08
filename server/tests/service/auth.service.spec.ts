import { describe, expect, it, vi } from "vitest";
import { generate, generateSecret } from "otplib";
import {
  checkAuth,
  checkUserHasTOTPSetup,
  enforceAuth,
  getSecretByUsername,
  getTokensByUserId,
  getUserByUsername,
  updateAuth,
  updateTotp,
  verifyTOTP,
} from "../../src/services/auth.service.ts";
import { AuthRepo } from "../../src/repository.ts";

const user = { username: "rahh", password: "rahh", userId: "rahh" };
const user2 = { username: "notRahhh", password: "rahh", userId: "notRahhh" }; // same password, but should be different hash because of different salt

describe("updateAuth", () => {
  it("should hash passwords with a salt", async () => {
    const spy = vi.spyOn(crypto, "getRandomValues");

    await updateAuth(user.username, user.password, user.userId);
    await updateAuth(user2.username, user2.password, user2.userId);
    const auth1 = await AuthRepo.find(user.username);
    const auth2 = await AuthRepo.find(user2.username);
    expect(auth1).not.toBeNull();
    expect(auth2).not.toBeNull();
    expect(auth1!.password).not.toEqual(user.password);
    expect(auth2!.password).not.toEqual(user2.password);
    expect(auth1!.password).not.toEqual(auth2!.password);
    expect(spy).toHaveBeenCalledWith(expect.any(Uint8Array));
    expect(spy).toHaveBeenCalledWith(expect.any(Uint8Array));
  });

  it("should hash the passwords", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const auth = await AuthRepo.find(user.username);
    expect(auth).not.toBeNull();
    expect(auth!.password).not.toEqual(user.password);
  });

  it("should create a new salt every time", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const auth1 = await AuthRepo.find(user.username);
    await updateAuth(user.username, user.password, user.userId);
    const auth2 = await AuthRepo.find(user.username);
    expect(auth1).not.toBeNull();
    expect(auth2).not.toBeNull();
    expect(auth1!.salt).not.toEqual(auth2!.salt);
  });
});

describe("checkAuth", () => {
  it("should return the user if the username and password are correct", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const result = await checkAuth({ username: user.username, password: user.password });
    expect(result).toEqual({ username: user.username, userId: user.userId });
  });

  it("should return null if the username is incorrect", async () => {
    const result = await checkAuth({ username: "nonexistent", password: "password" });
    expect(result).toBeNull();
  });

  it("should return null if the password is incorrect", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const result = await checkAuth({ username: user.username, password: "wrongpassword" });
    expect(result).toBeNull();
  });
});

describe("getUserByUsername", () => {
  it("should return a bot user without hitting the repo", async () => {
    const result = await getUserByUsername("botBlippy");
    expect(result).toEqual({ username: "botBlippy", userId: "botBlippy" });
  });

  it("should return null for a username that does not exist", async () => {
    const result = await getUserByUsername("nobody");
    expect(result).toBeNull();
  });

  it("should return the user for an existing username", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const result = await getUserByUsername(user.username);
    expect(result).toEqual({ username: user.username, userId: user.userId });
  });
});

describe("getTokensByUserId", () => {
  it("should return null for a userId that does not exist", async () => {
    const result = await getTokensByUserId("no-such-id");
    expect(result).toBeNull();
  });

  it("should return tokens for an existing user", async () => {
    // seeded users have tokens stored in UserRepo; user1 is seeded
    const auth = await AuthRepo.find("user1");
    expect(auth).not.toBeNull();
    const result = await getTokensByUserId(auth!.userId);
    expect(result).not.toBeNull();
    expect(result).toHaveProperty("accessToken");
    expect(result).toHaveProperty("refreshToken");
  });
});

describe("enforceAuth", () => {
  it("should return the user when credentials are correct", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const result = await enforceAuth({ username: user.username, password: user.password });
    expect(result).toEqual({ username: user.username, userId: user.userId });
  });

  it("should throw when credentials are incorrect", async () => {
    await expect(enforceAuth({ username: "nobody", password: "nope" })).rejects.toThrow(
      "Invalid auth",
    );
  });
});

describe("updateTotp", () => {
  it("should do nothing when the username does not exist", async () => {
    // covers !auth → return early branch
    await expect(updateTotp("nobody", "SECRET")).resolves.toBeUndefined();
  });

  it("should store the totp secret for an existing user", async () => {
    await updateAuth(user.username, user.password, user.userId);
    await updateTotp(user.username, "MYSECRET");
    const auth = await AuthRepo.find(user.username);
    expect(auth!.totpSecret).toBe("MYSECRET");
  });
});

describe("verifyTOTP", () => {
  it("should return false when the user does not exist", async () => {
    const result = await verifyTOTP({ username: "nobody", password: "x" });
    expect(result).toBe(false);
  });

  it("should return false when no totp secret is set (covers !totpSecret branch)", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const result = await verifyTOTP({ username: user.username, password: user.password });
    expect(result).toBe(false);
  });

  it("should return false when totpCode is absent (covers !totpCode branch)", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const secret = generateSecret();
    await updateTotp(user.username, secret);
    // totpCode is optional — omitting it makes !auth.totpCode truthy
    const result = await verifyTOTP({ username: user.username, password: user.password });
    expect(result).toBe(false);
  });

  it("should return false for an invalid totp code (covers !verifyTOTP.valid branch)", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const secret = generateSecret();
    await updateTotp(user.username, secret);
    const result = await verifyTOTP({
      username: user.username,
      password: user.password,
      totpCode: "000000",
    });
    expect(result).toBe(false);
  });

  it("should return true for a valid totp code", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const secret = generateSecret();
    await updateTotp(user.username, secret);
    const token = await generate({ secret });
    const result = await verifyTOTP({
      username: user.username,
      password: user.password,
      totpCode: token,
    });
    expect(result).toBe(true);
  });
});

describe("checkUserHasTOTPSetup", () => {
  it("should return false when the user does not exist", async () => {
    const result = await checkUserHasTOTPSetup("nobody");
    expect(result).toBe(false);
  });

  it("should return false when no totp secret is set", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const result = await checkUserHasTOTPSetup(user.username);
    expect(result).toBe(false);
  });

  it("should return true when a totp secret is set", async () => {
    await updateAuth(user.username, user.password, user.userId);
    await updateTotp(user.username, generateSecret());
    const result = await checkUserHasTOTPSetup(user.username);
    expect(result).toBe(true);
  });
});

describe("getSecretByUsername", () => {
  it("should return null when the user does not exist", async () => {
    const result = await getSecretByUsername("nobody");
    expect(result).toBeNull();
  });

  it("should return null when no totp secret is set", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const result = await getSecretByUsername(user.username);
    expect(result).toBeNull();
  });

  it("should return the secret when one is set", async () => {
    await updateAuth(user.username, user.password, user.userId);
    const secret = generateSecret();
    await updateTotp(user.username, secret);
    const result = await getSecretByUsername(user.username);
    expect(result).toBe(secret);
  });
});
