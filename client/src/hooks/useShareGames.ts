import { useState } from "react";
import useLoginContext from "./useLoginContext.ts";
import useAuth from "./useAuth.ts";
import useAddToConversation from "./useAddToConversation.ts";
import type { SafeUserInfo } from "@gamenite/shared";

/**
 * Hook for sharing a game link with a friend via DM.
 * Fetches the friends list, creates/finds a DM with the chosen friend,
 * and sends the game link as a message.
 *
 * @throws if outside a LoginContext
 */
export default function useShareGames() {
  const auth = useAuth();
  const { socket } = useLoginContext();
  const { createAndAdd } = useAddToConversation();
  const [friends, setFriends] = useState<SafeUserInfo[] | null>(null);
  const [sending, setSending] = useState(false);

  /**
   * Fetch the current user's friends (mutual follows).
   * Requires a client service function — adjust the import to match your setup.
   */
  async function fetchFriends(getFriendsFn: () => Promise<SafeUserInfo[]>) {
    setFriends(null);
    const result = await getFriendsFn();
    setFriends(result);
  }

  /**
   * Send a game link to a friend.
   * Creates or finds a DM with them, then sends the link as a message.
   *
   * @param friendUsername - The friend to send the link to
   * @param gameId - The ID of the game to share
   * @returns the conversation ID the message was sent in
   */
  async function shareWithFriend(friendUsername: string, gameId: string): Promise<string> {
    setSending(true);

    try {
      const conversationId = await createAndAdd(friendUsername);
      const gameLink = `/game/${gameId}`;
      const messageText = `Come join my game! ${gameLink}`;

      await new Promise<void>((resolve) => {
        const handleMessage = (payload: { conversationId: string }) => {
          if (payload.conversationId === conversationId) {
            socket.off("dmNewMessage", handleMessage);
            resolve();
          }
        };

        socket.on("dmNewMessage", handleMessage);
        socket.emit("dmSendMessage", {
          auth,
          payload: { conversationId, text: messageText },
        });
      });

      return conversationId;
    } finally {
      setSending(false);
    }
  }

  return { friends, fetchFriends, shareWithFriend, sending };
}
