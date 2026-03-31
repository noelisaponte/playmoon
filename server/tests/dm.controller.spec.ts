import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { io as ioClient, type Socket as ClientSocket } from "socket.io-client";
import { httpServer } from "../src/app.ts";
import "./setup.ts";

const PORT = 4567;
let client1: ClientSocket;
let client2: ClientSocket;

const auth1 = { username: "user0", password: "pwd0000" };
const auth2 = { username: "user1", password: "pwd1111" };

function connectClient(auth: { username: string; password: string }): Promise<ClientSocket> {
  return new Promise((resolve) => {
    const client = ioClient(`http://localhost:${PORT}`);
    client.on("connect", () => resolve(client));
  });
}

function emitAndWait<T>(
  client: ClientSocket,
  event: string,
  payload: unknown,
  responseEvent: string,
): Promise<T> {
  return new Promise((resolve) => {
    client.once(responseEvent, (data: T) => resolve(data));
    client.emit(event, payload);
  });
}

beforeEach(async () => {
  await new Promise<void>((resolve) => httpServer.listen(PORT, resolve));
  client1 = await connectClient(auth1);
  client2 = await connectClient(auth2);
});

afterEach(async () => {
  client1.disconnect();
  client2.disconnect();
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
});

describe("DM socket events", () => {
  describe("dmCreate", () => {
    it("should create a conversation and return it via dmOpened", async () => {
      const convo = await emitAndWait<{ conversationId: string; participants: unknown[] }>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );
      expect(convo).toHaveProperty("conversationId");
      expect(convo).toHaveProperty("participants");
      expect(convo).toHaveProperty("messages");
      expect(convo.participants).toHaveLength(1);
    });
  });
  });
/*
  describe("dmOpen", () => {
    it("should open an existing conversation", async () => {
      const created = await emitAndWait<{ conversationId: string }>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );
      const opened = await emitAndWait<{ conversationId: string }>(
        client1,
        "dmOpen",
        { auth: auth1, payload: created.conversationId },
        "dmOpened",
      );
      expect(opened.conversationId).toBe(created.conversationId);
    });
  });

  describe("dmAddParticipant", () => {
    it("should add a user to the conversation", async () => {
      const created = await emitAndWait<{
        conversationId: string;
        participants: { username: string }[];
      }>(client1, "dmCreate", { auth: auth1, payload: undefined }, "dmOpened");

      const updated = await emitAndWait<{
        conversationId: string;
        participants: { username: string }[];
      }>(
        client1,
        "dmAddParticipant",
        {
          auth: auth1,
          payload: { conversationId: created.conversationId, username: auth2.username },
        },
        "dmParticipantAdded",
      );

      expect(updated.participants).toHaveLength(2);
      expect(updated.participants.map((p) => p.username)).toContain(auth2.username);
    });
  });

  describe("dmSendMessage", () => {
    it("should send a message and broadcast it", async () => {
      const created = await emitAndWait<{ conversationId: string }>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );
      await emitAndWait(
        client1,
        "dmAddParticipant",
        {
          auth: auth1,
          payload: { conversationId: created.conversationId, username: auth2.username },
        },
        "dmParticipantAdded",
      );
      await emitAndWait(
        client2,
        "dmOpen",
        { auth: auth2, payload: created.conversationId },
        "dmOpened",
      );
      const messagePromise = new Promise<{ conversationId: string; message: { text: string } }>(
        (resolve) => {
          client2.once(
            "dmNewMessage",
            (data: { conversationId: string; message: { text: string } }) => resolve(data),
          );
        },
      );

      client1.emit("dmSendMessage", {
        auth: auth1,
        payload: { conversationId: created.conversationId, text: "hello!" },
      });

      const received = await messagePromise;
      expect(received.conversationId).toBe(created.conversationId);
      expect(received.message.text).toBe("hello!");
    });
  });

  describe("dmList", () => {
    it("should return conversations for the user", async () => {
      await emitAndWait(client1, "dmCreate", { auth: auth1, payload: undefined }, "dmOpened");
      const conversations = await emitAndWait<{ conversationId: string }[]>(
        client1,
        "dmList",
        { auth: auth1, payload: undefined },
        "dmListResult",
      );

      expect(Array.isArray(conversations)).toBe(true);
      expect(conversations.length).toBeGreaterThanOrEqual(1);
    });

    it("should not include conversations the user is not in", async () => {
      await emitAndWait(client1, "dmCreate", { auth: auth1, payload: undefined }, "dmOpened");
      const conversations = await emitAndWait<{ participants: { username: string }[] }[]>(
        client2,
        "dmList",
        { auth: auth2, payload: undefined },
        "dmListResult",
      );
      const hasUser1Convo = conversations.some((c) =>
        c.participants.some((p) => p.username === auth1.username),
      );
      expect(hasUser1Convo).toBe(false);
    });
  });

  describe("dmClose", () => {
    it("should stop receiving messages after closing", async () => {
      const created = await emitAndWait<{ conversationId: string }>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );
      client1.emit("dmClose", { auth: auth1, payload: created.conversationId });
      let receivedMessage = false;
      client1.once("dmNewMessage", () => {
        receivedMessage = true;
      });
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(receivedMessage).toBe(false);
    });
  });
});
*/
