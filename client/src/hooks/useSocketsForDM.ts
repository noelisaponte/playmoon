import { useEffect, useState } from "react";
import useLoginContext from "./useLoginContext.ts";
import useAuth from "./useAuth.ts";
import type {
  DMOpenPayload,
  DMNewMessagePayload,
  DMConversationInfo,
} from "@gamenite/shared/src/dm.types.ts";
import type { MessageInfo } from "@gamenite/shared";

export default function useSocketsForDM(conversationId: string | null, targetUesrname: string | null) {
  const auth = useAuth();
  const { user, socket } = useLoginContext();
  const [conversation, setConversation] = useState<DMConversationInfo | null>(null);
  const [messages, setMessages] = useState<MessageInfo[] | null>(null);

  useEffect(() => {
    const handleDMOpened = (dm: DMConversationInfo) => {
      if (conversationId && dm.conversationId !== conversationId) return;
      if(!conversationId && !dm.participants.some((p) => p.username === targetUesrname)) return;
      socket.off("dmOpened", handleDMOpened);
      setConversation(dm);
      setMessages([...dm.messages]);
      socket.on("dmNewMessage", handleNewMessage);
    };

    const handleNewMessage = (payload: DMNewMessagePayload) => {
      if (payload.conversationId !== conversationId) return;
      setMessages((prev) => {
        if (!prev) return null;
        return [...prev, payload.message];
      });
    };

    const openPayload: DMOpenPayload = {
      conversationId,
      targetUsername: targetUesrname ?? undefined,
    };

    socket.emit("dmOpen", { auth, payload: openPayload });
    socket.on("dmOpened", handleDMOpened);

    return () => {
      socket.off("dmOpened", handleDMOpened);
      socket.off("dmNewMessage", handleNewMessage);
      if (conversation) {
        socket.emit("dmClose", { auth, payload: conversation.conversationId });
      }
    };
  }, [socket, auth, conversationId, targetUesrname, user]);

  function handleMessageCreation(text: string) {
    if (!conversation) return;
    socket.emit("dmSendMessage", {
      auth,
      payload: { conversationId: conversation.conversationId, text },
    });
  }

  return { conversation, messages, handleMessageCreation };
}