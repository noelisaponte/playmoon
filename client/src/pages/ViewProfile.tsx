import type { SafeUserInfo } from "@gamenite/shared";
import { useEffect, useState } from "react";
import useTimeSince from "../hooks/useTimeSince";
import { followUser, getUserById } from "../services/userService";
import useAuth from "../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import useAddToConversation from "../hooks/useAddToConversation";
import useLoginContext from "../hooks/useLoginContext";

interface ViewProfileProps {
  username: string;
}

export default function ViewProfile({ username }: ViewProfileProps) {
  const [componentState, setComponentState] = useState<
    { type: "waiting" } | { type: "error"; msg: string } | { type: "profile"; user: SafeUserInfo }
  >({ type: "waiting" });
  const [followState, setFollowState] = useState<{
    status: "idle" | "submitting" | "done" | "error";
    msg?: string;
  }>({ status: "idle" });
  const timeSince = useTimeSince();
  const auth = useAuth();
  const { user } = useLoginContext();
  const navigate = useNavigate();
  const { conversations, fetchConversations, addToExisting, createAndAdd } = useAddToConversation();
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedConvoId, setSelectedConvoId] = useState<string>("new");

  useEffect(() => {
    let cancel = false;
    setFollowState({ status: "idle" });
    getUserById(auth, username)
      .then((response) => {
        if (cancel) return;
        if ("error" in response) {
          setComponentState({ type: "error", msg: response.error });
        } else {
          setComponentState({ type: "profile", user: response });
        }
      })
      .catch((err) => {
        if (cancel) return;
        setComponentState({ type: "error", msg: `${err}` });
      });

    return () => {
      cancel = true;
    };
  }, [username, auth]);

  async function handleFollow() {
    setFollowState({ status: "submitting" });
    const response = await followUser(auth, username);
    if ("error" in response) {
      setFollowState({ status: "error", msg: response.error });
      return;
    }
    setFollowState({ status: "done" });
  function handleShowDropdown() {
    setShowDropdown(true);
    setSelectedConvoId("new");
    fetchConversations(username);
  }
  function handleAdd() {
    const promise =
      selectedConvoId === "new" ? createAndAdd(username) : addToExisting(selectedConvoId, username);

    promise.then((convId) => {
      setShowDropdown(false);
      navigate(`/dm/${convId}`);
    });
  }

  function convoDisplayName(convo: { participants: SafeUserInfo[] }): string {
    const others = convo.participants.filter((p) => p.username !== user.username);
    if (others.length === 0) return "Just you";
    return others.map((p) => p.username).join(", ");
  }

  switch (componentState.type) {
    case "error":
      return <div style={{ color: "#f00" }}>{componentState.msg}</div>;
    case "waiting":
      return <div>Loading...</div>;
    case "profile":
      return (
        <>
          <h2>Profile for {componentState.user.display}</h2>
          <div>
            <ul>
              <li>Username: {componentState.user.username}</li>
              <li>Account created {timeSince(componentState.user.createdAt)}</li>
            </ul>
          </div>
          <button
            className="secondary narrow"
            disabled={followState.status === "submitting" || followState.status === "done"}
            onClick={(e) => {
              e.preventDefault();
              void handleFollow();
            }}
          >
            {followState.status === "done"
              ? "Following"
              : followState.status === "submitting"
                ? "Following..."
                : "Follow"}
          </button>
          {followState.status === "error" && followState.msg && (
            <p className="error-message">{followState.msg}</p>
          {username !== user.username && (
            <div>
              {!showDropdown ? (
                <button className="primary narrow" onClick={handleShowDropdown}>
                  Add to Conversation
                </button>
              ) : (
                <div>
                  {conversations === null ? (
                    <span>Loading...</span>
                  ) : (
                    <>
                      <select
                        value={selectedConvoId}
                        onChange={(e) => setSelectedConvoId(e.target.value)}
                      >
                        <option value="new">Create new conversation</option>
                        {conversations.map((convo) => (
                          <option key={convo.conversationId} value={convo.conversationId}>
                            {convoDisplayName(convo)}
                          </option>
                        ))}
                      </select>
                      <button style={{ marginLeft: 8 }} onClick={handleAdd}>
                        Add
                      </button>
                      <button style={{ marginLeft: 4 }} onClick={() => setShowDropdown(false)}>
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      );
  }
}
