import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { io as ioClient, type Socket as ClientSocket } from "socket.io-client";
import { httpServer } from "../src/app.ts";
import "./setup.ts";

const PORT = 4567;
let client1: ClientSocket;
let client2: ClientSocket;

const auth1 = { username: "user0", password: "pwd0000" };
const auth2 = { username: "user1", password: "pwd1111" };

interface Participant {
  user: { username: string };
  status: "pending" | "accepted";
}

interface ConvoPayload {
  conversationId: string;
  participants: Participant[];
  messages: unknown[];
}

function connectClient(): Promise<ClientSocket> {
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
  client1 = await connectClient();
  client2 = await connectClient();
});

afterEach(async () => {
  client1.disconnect();
  client2.disconnect();
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
});

describe("DM socket events", () => {
  describe("dmCreate", () => {
    it("should create a conversation and return it via dmOpened", async () => {
      const convo = await emitAndWait<ConvoPayload>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );
      expect(convo).toHaveProperty("conversationId");
      expect(convo).toHaveProperty("participants");
      expect(convo).toHaveProperty("messages");
      expect(convo.participants).toHaveLength(1);
      expect(convo.participants[0].user.username).toBe(auth1.username);
      expect(convo.participants[0].status).toBe("accepted");
    });

    it("should not emit dmOpened when auth credentials are invalid", async () => {
      let received = false;
      client1.once("dmOpened", () => {
        received = true;
      });

      client1.emit("dmCreate", {
        auth: { username: "user0", password: "wrongpassword" },
        payload: undefined,
      });

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(received).toBe(false);
    });
  });

  describe("dmOpen", () => {
    it("should open an existing conversation", async () => {
      const created = await emitAndWait<ConvoPayload>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );
      const opened = await emitAndWait<ConvoPayload>(
        client1,
        "dmOpen",
        { auth: auth1, payload: created.conversationId },
        "dmOpened",
      );
      expect(opened.conversationId).toBe(created.conversationId);
    });
    it("should not emit dmOpened for an invalid conversation ID", async () => {
      let received = false;
      client1.once("dmOpened", () => {
        received = true;
      });

      client1.emit("dmOpen", { auth: auth1, payload: "nonexistent-id" });

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(received).toBe(false);
    });
  });

  describe("dmAddParticipant", () => {
    it("should add a user to the conversation with pending status", async () => {
      const created = await emitAndWait<ConvoPayload>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );

      const updated = await emitAndWait<ConvoPayload>(
        client1,
        "dmAddParticipant",
        {
          auth: auth1,
          payload: { conversationId: created.conversationId, username: auth2.username },
        },
        "dmParticipantAdded",
      );

      expect(updated.participants).toHaveLength(2);
      const addedUser = updated.participants.find((p) => p.user.username === auth2.username);
      expect(addedUser).toBeDefined();
      expect(addedUser!.status).toBe("pending");
    });
    it("should not emit dmParticipantAdded when adding a nonexistent user", async () => {
      const created = await emitAndWait<ConvoPayload>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );
      let received = false;
      client1.once("dmParticipantAdded", () => {
        received = true;
      });

      client1.emit("dmAddParticipant", {
        auth: auth1,
        payload: { conversationId: created.conversationId, username: "ghost_user" },
      });

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(received).toBe(false);
    });

    it("should not emit dmParticipantAdded for an invalid conversation ID", async () => {
      let received = false;
      client1.once("dmParticipantAdded", () => {
        received = true;
      });

      client1.emit("dmAddParticipant", {
        auth: auth1,
        payload: { conversationId: "nonexistent-id", username: auth2.username },
      });

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(received).toBe(false);
    });
  });

  describe("dmAcceptDM", () => {
    it("should change status from pending to accepted", async () => {
      const created = await emitAndWait<ConvoPayload>(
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

      const accepted = await emitAndWait<ConvoPayload>(
        client2,
        "dmAcceptDM",
        { auth: auth2, payload: created.conversationId },
        "dmAccepted",
      );

      const user2Participant = accepted.participants.find(
        (p) => p.user.username === auth2.username,
      );
      expect(user2Participant).toBeDefined();
      expect(user2Participant!.status).toBe("accepted");
    });

    it("should emit dmListUpdated to the accepting user", async () => {
      const created = await emitAndWait<ConvoPayload>(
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

      const listUpdatedPromise = new Promise<ConvoPayload[]>((resolve) => {
        client2.once("dmListUpdated", (data: ConvoPayload[]) => resolve(data));
      });

      client2.emit("dmAcceptDM", { auth: auth2, payload: created.conversationId });

      const updatedList = await listUpdatedPromise;
      expect(Array.isArray(updatedList)).toBe(true);
      const found = updatedList.find((c) => c.conversationId === created.conversationId);
      expect(found).toBeDefined();
    });

    it("should notify other room participants via dmParticipantAccepted", async () => {
      const created = await emitAndWait<ConvoPayload>(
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
      const participantAcceptedPromise = new Promise<{ conversationId: string; username: string }>(
        (resolve) => {
          client1.once(
            "dmParticipantAccepted",
            (data: { conversationId: string; username: string }) => resolve(data),
          );
        },
      );

      client2.emit("dmAcceptDM", { auth: auth2, payload: created.conversationId });

      const notification = await participantAcceptedPromise;
      expect(notification.conversationId).toBe(created.conversationId);
      expect(notification.username).toBe(auth2.username);
    });
  });

  describe("dmDeclineDM", () => {
    it("should remove the user from the conversation", async () => {
      const created = await emitAndWait<ConvoPayload>(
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

      const declined = await emitAndWait<{ conversationId: string }>(
        client2,
        "dmDeclineDM",
        { auth: auth2, payload: created.conversationId },
        "dmDeclined",
      );

      expect(declined.conversationId).toBe(created.conversationId);
      const conversations = await emitAndWait<ConvoPayload[]>(
        client2,
        "dmList",
        { auth: auth2, payload: undefined },
        "dmListResult",
      );
      const found = conversations.find((c) => c.conversationId === created.conversationId);
      expect(found).toBeUndefined();
    });

    it("should emit dmListUpdated to the declining user", async () => {
      const created = await emitAndWait<ConvoPayload>(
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

      const listUpdatedPromise = new Promise<ConvoPayload[]>((resolve) => {
        client2.once("dmListUpdated", (data: ConvoPayload[]) => resolve(data));
      });

      client2.emit("dmDeclineDM", { auth: auth2, payload: created.conversationId });

      const updatedList = await listUpdatedPromise;
      expect(Array.isArray(updatedList)).toBe(true);
      const found = updatedList.find((c) => c.conversationId === created.conversationId);
      expect(found).toBeUndefined();
    });
  });

  describe("dmSendMessage", () => {
    it("should send a message and broadcast it to accepted participants", async () => {
      const created = await emitAndWait<ConvoPayload>(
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
        "dmAcceptDM",
        { auth: auth2, payload: created.conversationId },
        "dmAccepted",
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

    it("should send a message with a game link and attempt game invites silently", async () => {
      const created = await emitAndWait<ConvoPayload>(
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
        "dmAcceptDM",
        { auth: auth2, payload: created.conversationId },
        "dmAccepted",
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
        payload: {
          conversationId: created.conversationId,
          text: "Join my game: /game/nonexistent-game-id",
        },
      });

      const received = await messagePromise;
      expect(received.conversationId).toBe(created.conversationId);
      expect(received.message.text).toContain("/game/nonexistent-game-id");
    });

    it("should not broadcast when sending to a nonexistent conversation", async () => {
      let received = false;
      client1.once("dmNewMessage", () => {
        received = true;
      });

      client1.emit("dmSendMessage", {
        auth: auth1,
        payload: { conversationId: "nonexistent-id", text: "hello" },
      });

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(received).toBe(false);
    });

    it("should reject messages from pending participants", async () => {
      const created = await emitAndWait<ConvoPayload>(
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

      let receivedMessage = false;
      client1.once("dmNewMessage", () => {
        receivedMessage = true;
      });

      client2.emit("dmSendMessage", {
        auth: auth2,
        payload: { conversationId: created.conversationId, text: "sneaky message" },
      });

      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(receivedMessage).toBe(false);
    });
  });

  describe("dmList", () => {
    it("should return conversations for the user", async () => {
      const created = await emitAndWait<ConvoPayload>(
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

      const conversations = await emitAndWait<ConvoPayload[]>(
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

      const conversations = await emitAndWait<ConvoPayload[]>(
        client2,
        "dmList",
        { auth: auth2, payload: undefined },
        "dmListResult",
      );

      const hasUser1Convo = conversations.some((c) =>
        c.participants.some((p) => p.user.username === auth1.username),
      );
      expect(hasUser1Convo).toBe(false);
    });

    it("should include pending conversations for the added user", async () => {
      const created = await emitAndWait<ConvoPayload>(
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

      const conversations = await emitAndWait<ConvoPayload[]>(
        client2,
        "dmList",
        { auth: auth2, payload: undefined },
        "dmListResult",
      );

      const found = conversations.find((c) => c.conversationId === created.conversationId);
      expect(found).toBeDefined();
      expect(found!.messages).toHaveLength(0);
    });
  });

  describe("dmLeaveDM", () => {
    it("should remove the user and stop receiving messages", async () => {
      const created = await emitAndWait<ConvoPayload>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );

      const left = await emitAndWait<{ conversationId: string }>(
        client1,
        "dmLeaveDM",
        { auth: auth1, payload: created.conversationId },
        "dmLeft",
      );

      expect(left.conversationId).toBe(created.conversationId);

      const conversations = await emitAndWait<ConvoPayload[]>(
        client1,
        "dmList",
        { auth: auth1, payload: undefined },
        "dmListResult",
      );

      const found = conversations.find((c) => c.conversationId === created.conversationId);
      expect(found).toBeUndefined();
    });

    it("should emit dmListUpdated after leaving", async () => {
      const created = await emitAndWait<ConvoPayload>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );

      const listUpdatedPromise = new Promise<ConvoPayload[]>((resolve) => {
        client1.once("dmListUpdated", (data: ConvoPayload[]) => resolve(data));
      });

      client1.emit("dmLeaveDM", { auth: auth1, payload: created.conversationId });

      const updatedList = await listUpdatedPromise;
      expect(Array.isArray(updatedList)).toBe(true);
      const found = updatedList.find((c) => c.conversationId === created.conversationId);
      expect(found).toBeUndefined();
    });
  });

  describe("dmClose", () => {
    it("should stop receiving messages after closing the socket room", async () => {
      const created = await emitAndWait<ConvoPayload>(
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

      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(receivedMessage).toBe(false);
    });
    it("should handle closing a conversation the socket never joined", async () => {
      const created = await emitAndWait<ConvoPayload>(
        client1,
        "dmCreate",
        { auth: auth1, payload: undefined },
        "dmOpened",
      );
      let errored = false;
      client2.once("error", () => {
        errored = true;
      });

      client2.emit("dmClose", { auth: auth2, payload: created.conversationId });

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(errored).toBe(false);
    });
  });
});
