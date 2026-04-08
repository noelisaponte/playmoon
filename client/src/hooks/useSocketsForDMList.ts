import { useEffect, useState, useCallback } from "react";
import useLoginContext from "./useLoginContext.ts";
import useAuth from "./useAuth.ts";
import type { DMConversationInfo } from "@gamenite/shared/src/dm.types.ts";

/**
 * Custom hook to fetch and subscribe to the user's DM conversation list.
 *
 * @throws if outside a LoginContext
 * @returns an object containing
 * - `conversations`: the list of conversations (null while loading)
 */
export default function useSocketsForDMList() {
  const auth = useAuth();
  const { socket } = useLoginContext();
  const [conversations, setConversations] = useState<DMConversationInfo[] | null>(null);
  const fetchList = useCallback(() => {
    socket.emit("dmList", { auth, payload: undefined });
  }, [socket, auth]);

  useEffect(() => {
    const sortByNewest = (list: DMConversationInfo[]) =>
      [...list].sort(
        (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime(),
      );

    const handleDMList = (payload: DMConversationInfo[]) => {
      setConversations(sortByNewest(payload));
    };

    const handleRefresh = () => {
      fetchList();
    };
    fetchList();
    const interval = setInterval(fetchList, 3000);

    socket.on("dmListResult", handleDMList);
    socket.on("dmListUpdated", handleDMList);
    socket.on("dmAccepted", handleRefresh);
    socket.on("dmDeclined", handleRefresh);
    socket.on("dmLeft", handleRefresh);
    socket.on("dmParticipantAdded", handleRefresh);

    return () => {
      clearInterval(interval);
      socket.off("dmListResult", handleDMList);
      socket.off("dmListUpdated", handleDMList);
      socket.off("dmAccepted", handleRefresh);
      socket.off("dmDeclined", handleRefresh);
      socket.off("dmLeft", handleRefresh);
      socket.off("dmParticipantAdded", handleRefresh);
    };
  }, [socket, auth, fetchList]);

  function refresh() {
    socket.emit("dmList", { auth, payload: undefined });
  }

  return { conversations, refresh };
}
