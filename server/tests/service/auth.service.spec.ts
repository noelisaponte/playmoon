import { describe, expect, it, vi } from "vitest";
import { checkAuth, updateAuth } from "../../src/services/auth.service.ts";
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
