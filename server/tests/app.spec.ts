import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { io as ioClient, type Socket as ClientSocket } from "socket.io-client";
import { httpServer } from "../src/app.ts";

const PORT = 4568;

// Seeded user available after resetEverythingToDefaults()
const auth0 = { username: "user0", password: "pwd0000" };

function connectClient(): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const client = ioClient(`http://localhost:${PORT}`);
    client.on("connect", () => resolve(client));
    client.on("connect_error", reject);
  });
}

beforeEach(async () => {
  await new Promise<void>((resolve) => httpServer.listen(PORT, resolve));
});

afterEach(async () => {
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
});

describe("app.ts – Socket.IO connection", () => {
  it("logs connection when a client connects", async () => {
    const spy = vi.spyOn(console, "log");
    const client = await connectClient();

    expect(spy).toHaveBeenCalledWith(expect.stringContaining("connected"));

    client.disconnect();
    await new Promise<void>((r) => setTimeout(r, 50));
    spy.mockRestore();
  });

  it("logs disconnection when a client disconnects", async () => {
    const client = await connectClient();
    const spy = vi.spyOn(console, "log");

    client.disconnect();
    await new Promise<void>((r) => setTimeout(r, 150));

    expect(spy).toHaveBeenCalledWith(expect.stringContaining("disconnected"));
    spy.mockRestore();
  });
});

describe("app.ts – socket.onAny (RECV logging)", () => {
  it("logs RECV error when the payload does not match the schema", async () => {
    const spy = vi.spyOn(console, "log");
    const client = await connectClient();

    // Payload missing the required { auth: { username } } structure
    client.emit("chatJoin", { notAuth: "bad-payload" });
    await new Promise<void>((r) => setTimeout(r, 100));

    expect(spy).toHaveBeenCalledWith(expect.stringContaining("RECV error:"));

    client.disconnect();
    spy.mockRestore();
  });

  it("logs RECV [socketId] when the payload matches the schema", async () => {
    const spy = vi.spyOn(console, "log");
    const client = await connectClient();

    client.emit("chatJoin", { auth: { username: "user1" }, payload: "some-room-id" });
    await new Promise<void>((r) => setTimeout(r, 100));

    expect(spy).toHaveBeenCalledWith(expect.stringContaining("RECV ["));

    client.disconnect();
    spy.mockRestore();
  });
});

describe("app.ts – socket.onAnyOutgoing (SEND logging)", () => {
  it("logs SEND when the server emits an event to the client", async () => {
    const spy = vi.spyOn(console, "log");
    const client = await connectClient();

    // dmCreate with valid credentials causes the server to emit "dmOpened" back,
    // which triggers the onAnyOutgoing handler
    await new Promise<void>((resolve) => {
      client.once("dmOpened", () => resolve());
      client.emit("dmCreate", { auth: auth0, payload: undefined });
    });

    expect(spy).toHaveBeenCalledWith(expect.stringContaining("SEND ["));

    client.disconnect();
    spy.mockRestore();
  });
});
