import { withAuth } from "@gamenite/shared";
import { type SocketAPI } from "../types.ts";
import { z } from "zod";
import {
  createDM,
  getDMById,
  getDMsForUser,
  addMessageToDM,
  addParticipantToDM,
  acceptDM,
  declineDM,
  leaveDM,
} from "../services/dm.service.ts";
import { getUserByUsername, enforceAuth } from "../services/auth.service.ts";
import { logSocketError } from "./socket.controller.ts";
import { inviteUserToGame } from "../services/game.service.ts";

// Zod schema for the dmSendMessage payload
const zDMSendMessagePayload = z.object({
  conversationId: z.string(),
  text: z.string(),
});

const zDMAddParticipantPayload = z.object({
  conversationId: z.string(),
  username: z.string(),
});

/**
 *
 * socket Handle a socket request to create a DM
 * Creates a conversation with just the user
 * joins the socket room
 */
export const socketCreate: SocketAPI = (socket) => async (body) => {
  try {
    const { auth } = withAuth(z.undefined()).parse(body);
    const user = await enforceAuth(auth);

    const conversation = await createDM(user);
    await socket.join(conversation.conversationId);
    socket.emit("dmOpened", conversation);
  } catch (err) {
    logSocketError(socket, err);
  }
};

/**
 * Handle a socket request to open an existing DM conversation.
 * Joins the socket room and emits the conversation back.
 */
export const socketOpen: SocketAPI = (socket) => async (body) => {
  try {
    const { auth, payload: conversationId } = withAuth(z.string()).parse(body);
    const user = await enforceAuth(auth);

    const conversation = await getDMById(conversationId, user);
    if (!conversation) {
      throw new Error(`user ${user.username} opened invalid conversation`);
    }

    await socket.join(conversation.conversationId);
    socket.emit("dmOpened", conversation);
  } catch (err) {
    logSocketError(socket, err);
  }
};

/**
 * Handle a socket request to close/leave a DM conversation.
 * Stops sending updates to this socket for that conversation.
 */
export const socketClose: SocketAPI = (socket) => async (body) => {
  try {
    const { auth, payload: conversationId } = withAuth(z.string()).parse(body);
    const user = await enforceAuth(auth);

    if (!socket.rooms.has(conversationId)) {
      throw new Error(`user ${user.username} closed DM they weren't in`);
    }

    await socket.leave(conversationId);
  } catch (err) {
    logSocketError(socket, err);
  }
};

/**
 * Handle a socket request to send a message in a DM conversation.
 * Stores the message and broadcasts it to everyone in the conversation.
 */
export const socketSendMessage: SocketAPI = (socket, io) => async (body) => {
  try {
    const {
      auth,
      payload: { conversationId, text },
    } = withAuth(zDMSendMessagePayload).parse(body);
    const user = await enforceAuth(auth);

    const message = await addMessageToDM(conversationId, user, text);
    const sharedGameIds = [...text.matchAll(/\/game\/([A-Za-z0-9-]+)/g)].map((match) => match[1]);
    const conversation = await getDMById(conversationId, user);

    if (conversation) {
      for (const gameId of sharedGameIds) {
        for (const participant of conversation.participants) {
          if (participant.user.username === user.username) continue;
          const invitedUser = await getUserByUsername(participant.user.username);
          if (!invitedUser) continue;
          try {
            await inviteUserToGame(gameId, user, invitedUser);
          } catch {
            // Ignore cases where the message wasn't a shareable private game.
          }
        }
      }
    }
    io.to(conversationId).emit("dmNewMessage", { conversationId, message });
  } catch (err) {
    logSocketError(socket, err);
  }
};

/**
 * Handles a socket request to add a participant to a DM
 */
export const socketAddParticipant: SocketAPI = (socket, io) => async (body) => {
  try {
    const {
      auth,
      payload: { conversationId, username },
    } = withAuth(zDMAddParticipantPayload).parse(body);
    const user = await enforceAuth(auth);

    const targetUser = await getUserByUsername(username);
    if (!targetUser) {
      throw new Error(`user ${user.username} tried to add nonexistent user ${username}`);
    }

    const conversation = await addParticipantToDM(conversationId, user, targetUser.userId);
    io.to(conversationId).emit("dmParticipantAdded", conversation);
  } catch (err) {
    logSocketError(socket, err);
  }
};

/**
 * Handle a socket request to list all DM conversations for the user.
 */
export const socketList: SocketAPI = (socket) => async (body) => {
  try {
    const { auth } = withAuth(z.undefined()).parse(body);
    const user = await enforceAuth(auth);
    const conversations = await getDMsForUser(user);
    socket.emit("dmListResult", conversations);
  } catch (err) {
    logSocketError(socket, err);
  }
};

/**
 * Handle a socket request to leave a DM conversation.
 * Removes the user from participants and notifies remaining members.
 * If the user was the last participant, the conversation is deleted.
 */
export const socketLeaveDM: SocketAPI = (socket) => async (body) => {
  try {
    const { auth, payload: conversationId } = withAuth(z.string()).parse(body);
    const user = await enforceAuth(auth);
    await leaveDM(conversationId, user);
    await socket.leave(conversationId);
    socket.emit("dmLeft", { conversationId });

    // Refresh the conversation list for this user
    const updatedList = await getDMsForUser(user);
    socket.emit("dmListUpdated", updatedList);
  } catch (err) {
    logSocketError(socket, err);
  }
};

/**
 * Handle a socket request to accept a pending DM conversation.
 * Changes the user's status from "pending" to "accepted",
 * allowing them to see and send messages.
 */
export const socketAcceptDM: SocketAPI = (socket, io) => async (body) => {
  try {
    const { auth, payload: conversationId } = withAuth(z.string()).parse(body);
    const user = await enforceAuth(auth);
    const conversation = await acceptDM(conversationId, user);
    await socket.join(conversationId);
    socket.emit("dmAccepted", conversation);

    // Refresh the conversation list for this user
    const updatedList = await getDMsForUser(user);
    socket.emit("dmListUpdated", updatedList);

    // Notify others that this user accepted
    socket.to(conversationId).emit("dmParticipantAccepted", {
      conversationId,
      username: user.username,
    });
  } catch (err) {
    logSocketError(socket, err);
  }
};

/**
 * Handle a socket request to decline a pending DM conversation.
 * Removes the user from the conversation entirely.
 */
export const socketDeclineDM: SocketAPI = (socket) => async (body) => {
  try {
    const { auth, payload: conversationId } = withAuth(z.string()).parse(body);
    const user = await enforceAuth(auth);
    await declineDM(conversationId, user);
    socket.emit("dmDeclined", { conversationId });

    // Refresh the conversation list for this user
    const updatedList = await getDMsForUser(user);
    socket.emit("dmListUpdated", updatedList);
  } catch (err) {
    logSocketError(socket, err);
  }
};
