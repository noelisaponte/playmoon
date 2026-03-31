import { useState } from "react";
import useShareGames from "../hooks/useShareGames.ts";
import useAuth from "../hooks/useAuth.ts";
import { getUserSocialInfoForViewer } from "../services/userService.ts";
import type { SafeUserInfo } from "@gamenite/shared";

interface ShareGameButtonProps {
  gameId: string;
}

export default function ShareGameButton({ gameId }: ShareGameButtonProps) {
  const auth = useAuth();
  const { friends, fetchFriends, shareWithFriend, sending } = useShareGames();
  const [showPicker, setShowPicker] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState<string>("");
  const [sent, setSent] = useState(false);

  function handleOpen() {
    setShowPicker(true);
    setSent(false);
    setSelectedFriend("");

    fetchFriends(async (): Promise<SafeUserInfo[]> => {
      const result = await getUserSocialInfoForViewer(auth, auth.username);
      if ("error" in result) return [];
      return result.friends ?? [];
    });
  }

  function handleSend() {
    if (!selectedFriend) return;
    shareWithFriend(selectedFriend, gameId).then(() => {
      setSent(true);
      setTimeout(() => {
        setShowPicker(false);
        setSent(false);
      }, 1500);
    });
  }

  if (!showPicker) {
    return (
      <button className="primary narrow" onClick={handleOpen}>
        Share with Friend
      </button>
    );
  }

  return (
    <div className="share-game-picker">
      {sent ? (
        <span>Sent!</span>
      ) : friends === null ? (
        <span>Loading friends...</span>
      ) : friends.length === 0 ? (
        <span>No friends yet. Follow someone and have them follow you back!</span>
      ) : (
        <>
          <select
            value={selectedFriend}
            onChange={(e) => setSelectedFriend(e.target.value)}
          >
            <option value="">Pick a friend</option>
            {friends.map((friend) => (
              <option key={friend.username} value={friend.username}>
                {friend.display || friend.username}
              </option>
            ))}
          </select>
          <button
            onClick={handleSend}
            disabled={!selectedFriend || sending}
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </>
      )}
      <button onClick={() => setShowPicker(false)}>Cancel</button>
    </div>
  );
}