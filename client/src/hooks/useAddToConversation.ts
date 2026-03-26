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
  const { socket } = useLoginContext();
  const [conversations, setConversations] = useState<DMConversationInfo[] | null>(null);

  /**
   * Fetch the user's conversations, filtering out any that
   * the target user is already a participant in.
   */
  function fetchConversations(excludeUsername: string) {
    setConversations(null);

    const handleList = (payload: DMConversationInfo[]) => {
      const eligible = payload.filter(
        (convo) => !convo.participants.some((p) => p.username === excludeUsername),
      );
      setConversations(eligible);
      socket.off("dmListResult", handleList);
    };

    socket.on("dmListResult", handleList);
    socket.emit("dmList", { auth, payload: undefined });
  }

  /**
   * Add a user to an existing conversation.
   * Resolves with the conversation ID once the server confirms.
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
   * Resolves with the new conversation ID once both steps complete.
   */
  function createAndAdd(username: string): Promise<string> {
    return new Promise((resolve) => {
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
    });
  }

  /**
   * Create a new empty conversation with only the current user.
   * Resolves with the new conversation ID.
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

  return { conversations, fetchConversations, addToExisting, createAndAdd, createConversation };
}
