import { useEffect, useRef, useState } from "react";
import useLoginContext from "./useLoginContext.ts";
import useAuth from "./useAuth.ts";
import type { DMNewMessagePayload, DMConversationInfo } from "@gamenite/shared/src/dm.types.ts";
import type { MessageInfo } from "@gamenite/shared";

/**
 * Hook to manage the socket connection for a single DM conversation.
 * Only call this with a known conversationId — not for creating new ones.
 *
 * @param conversationId - The ID of the conversation to open
 */
export default function useSocketsForDM(conversationId: string, onMessage?: () => void) {
  const auth = useAuth();
  const { user, socket } = useLoginContext();
  const [conversation, setConversation] = useState<DMConversationInfo | null>(null);
  const [messages, setMessages] = useState<MessageInfo[] | null>(null);
  const conversationIdRef = useRef<string | null>(null);

  useEffect(() => {
    const handleDMOpened = (dm: DMConversationInfo) => {
      if (dm.conversationId !== conversationId) return;
      socket.off("dmOpened", handleDMOpened);
      setConversation(dm);
      conversationIdRef.current = dm.conversationId;
      setMessages([...dm.messages]);
      socket.on("dmNewMessage", handleNewMessage);
    };

    const handleNewMessage = (payload: DMNewMessagePayload) => {
      if (payload.conversationId !== conversationId) return;
      setMessages((prev) => {
        if (!prev) return null;
        return [...prev, payload.message];
      });
      onMessage?.();
    };

    socket.emit("dmOpen", { auth, payload: conversationId });
    socket.on("dmOpened", handleDMOpened);

    return () => {
      socket.off("dmOpened", handleDMOpened);
      socket.off("dmNewMessage", handleNewMessage);
      if (conversationIdRef.current) {
        socket.emit("dmClose", { auth, payload: conversationIdRef.current });
      }
    };
  }, [socket, auth, conversationId, user, onMessage]);

  function handleMessageCreation(text: string) {
    if (!conversation) return;
    socket.emit("dmSendMessage", {
      auth,
      payload: { conversationId: conversation.conversationId, text },
    });
    onMessage?.();
  }

  return { conversation, messages, handleMessageCreation };
}
