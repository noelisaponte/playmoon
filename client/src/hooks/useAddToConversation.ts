import { useState } from "react";
import useLoginContext from "./useLoginContext.ts";
import useAuth from "./useAuth.ts";
import type { DMConversationInfo } from "@gamenite/shared/src/dm.types.ts";

/**
 * Hook for adding a user to a DM conversation.
 * Handles fetching conversations, adding to existing ones,
 * and creating new ones with a target user.
 * @throws if outside a LoginContext
 */
export default function useAddToConversation() {
  const auth = useAuth();
  const { user, socket } = useLoginContext();
  const [conversations, setConversations] = useState<DMConversationInfo[] | null>(null);

  /**
   * Fetch the user's conversations, filtering out any that
   * the target user is already a participant in.
   */
  function fetchConversations(excludeUsername: string) {
    setConversations(null);

    const handleList = (payload: DMConversationInfo[]) => {
      const eligible = payload.filter(
        (convo) => !convo.participants.some((p) => p.user.username === excludeUsername),
      );
      setConversations(eligible);
      socket.off("dmListResult", handleList);
    };

    socket.on("dmListResult", handleList);
    socket.emit("dmList", { auth, payload: undefined });
  }

  /**
   * Add a user to an existing conversation.
   */
  function addToExisting(conversationId: string, username: string): Promise<string> {
    return new Promise((resolve) => {
      const handleAdded = (updated: DMConversationInfo) => {
        if (updated.conversationId === conversationId) {
          socket.off("dmParticipantAdded", handleAdded);
          resolve(conversationId);
        }
      };

      socket.on("dmParticipantAdded", handleAdded);
      socket.emit("dmAddParticipant", {
        auth,
        payload: { conversationId, username },
      });
    });
  }

  /**
   * Create a new conversation, then add the target user to it.
   * Returns an existing one if there is already one with you two
   */
  function createAndAdd(username: string): Promise<string> {
    return new Promise((resolve) => {
      // First, check if a conversation already exists between just these two users
      const handleList = (payload: DMConversationInfo[]) => {
        socket.off("dmListResult", handleList);

        // Look for a conversation with exactly 2 participants:
        // the current user and the target user
        const existing = payload.find((convo) => {
          if (convo.participants.length !== 2) return false;
          const usernames = convo.participants.map((p) => p.user.username);
          return usernames.includes(user.username) && usernames.includes(username);
        });

        if (existing) {
          // Already have a conversation with this person
          resolve(existing.conversationId);
          return;
        }

        // No existing conversation — create one and add them
        const handleCreated = (convo: DMConversationInfo) => {
          socket.off("dmOpened", handleCreated);

          const handleAdded = (updated: DMConversationInfo) => {
            if (updated.conversationId === convo.conversationId) {
              socket.off("dmParticipantAdded", handleAdded);
              resolve(convo.conversationId);
            }
          };

          socket.on("dmParticipantAdded", handleAdded);
          socket.emit("dmAddParticipant", {
            auth,
            payload: { conversationId: convo.conversationId, username },
          });
        };

        socket.on("dmOpened", handleCreated);
        socket.emit("dmCreate", { auth, payload: undefined });
      };

      socket.on("dmListResult", handleList);
      socket.emit("dmList", { auth, payload: undefined });
    });
  }

  /**
   * Create a new empty conversation with only the current user.
   */
  function createConversation(): Promise<string> {
    return new Promise((resolve) => {
      const handleCreated = (convo: DMConversationInfo) => {
        socket.off("dmOpened", handleCreated);
        resolve(convo.conversationId);
      };

      socket.on("dmOpened", handleCreated);
      socket.emit("dmCreate", { auth, payload: undefined });
    });
  }
  /**
   * Leave a conversation. You are removed from participants
   * but the conversation stays for others.
   */
  function leaveConversation(conversationId: string): Promise<void> {
    return new Promise((resolve) => {
      const handleLeft = (payload: { conversationId: string }) => {
        if (payload.conversationId === conversationId) {
          socket.off("dmLeft", handleLeft);
          resolve();
        }
      };

      socket.on("dmLeft", handleLeft);
      socket.emit("dmLeaveDM", { auth, payload: conversationId });
    });
  }

  /**
   * Accept a pending DM conversation.
   * Resolves with the full conversation (including messages) once accepted.
   */
  function acceptConversation(conversationId: string): Promise<DMConversationInfo> {
    return new Promise((resolve) => {
      const handleAccepted = (convo: DMConversationInfo) => {
        if (convo.conversationId === conversationId) {
          socket.off("dmAccepted", handleAccepted);
          resolve(convo);
        }
      };

      socket.on("dmAccepted", handleAccepted);
      socket.emit("dmAcceptDM", { auth, payload: conversationId });
    });
  }

  /**
   * Decline a pending DM conversation.
   * Removes you from the conversation entirely.
   * Resolves when the server confirms.
   */
  function declineConversation(conversationId: string): Promise<void> {
    return new Promise((resolve) => {
      const handleDeclined = (payload: { conversationId: string }) => {
        if (payload.conversationId === conversationId) {
          socket.off("dmDeclined", handleDeclined);
          resolve();
        }
      };

      socket.on("dmDeclined", handleDeclined);
      socket.emit("dmDeclineDM", { auth, payload: conversationId });
    });
  }
  return {
    conversations,
    fetchConversations,
    addToExisting,
    createAndAdd,
    createConversation,
    leaveConversation,
    acceptConversation,
    declineConversation,
  };
}
