import type { SafeUserInfo } from "@gamenite/shared";
import type { DMParticipantInfo } from "@gamenite/shared/src/dm.types.ts";
import { useEffect, useState } from "react";
import useTimeSince from "../hooks/useTimeSince";
import {
  blockFollower,
  followUser,
  getUserById,
  getUserSocialInfoForViewer,
  unblockFollower,
  unfollowUser,
} from "../services/userService";
import useAuth from "../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import useAddToConversation from "../hooks/useAddToConversation";
import useLoginContext from "../hooks/useLoginContext";
import { ALL_ACHIEVEMENT_LIST } from "@gamenite/shared/src/achievement.types.ts";

interface ViewProfileProps {
  username: string;
}

export default function ViewProfile({ username }: ViewProfileProps) {
  const [componentState, setComponentState] = useState<
    | { type: "waiting" }
    | { type: "error"; msg: string }
    | {
        type: "profile";
        user: SafeUserInfo;
        isFollowing: boolean;
        isBlocked: boolean;
        hasBlockedYou: boolean;
      }
  >({ type: "waiting" });
  const [followState, setFollowState] = useState<{
    status: "idle" | "submitting" | "error";
    action?: "follow" | "unfollow" | "block" | "unblock";
    msg?: string;
  }>({ status: "idle" });
  const timeSince = useTimeSince();
  const auth = useAuth();
  const isOwnProfile = auth.username === username;
  const { user } = useLoginContext();
  const navigate = useNavigate();
  const { conversations, fetchConversations, addToExisting, createAndAdd } = useAddToConversation();
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedConvoId, setSelectedConvoId] = useState<string>("new");
  const profileUser = componentState.type === "profile" ? componentState.user : null;
  const earnedNames = new Set(profileUser?.achievements?.map((a) => a.achievementName) ?? []);

  useEffect(() => {
    let cancel = false;
    Promise.all([getUserById(auth, username), getUserSocialInfoForViewer(auth, username)])
      .then(([profileResponse, socialResponse]) => {
        if (cancel) return;
        if ("error" in profileResponse) {
          setComponentState({ type: "error", msg: profileResponse.error });
          return;
        }
        if ("error" in socialResponse) {
          setComponentState({ type: "error", msg: socialResponse.error });
          return;
        }
        setComponentState({
          type: "profile",
          user: profileResponse,
          isFollowing: socialResponse.relationship.isFollowing,
          isBlocked: socialResponse.relationship.isBlocked,
          hasBlockedYou: socialResponse.relationship.hasBlockedYou,
        });
      })
      .catch((err) => {
        if (cancel) return;
        setComponentState({ type: "error", msg: `${err}` });
      });
    return () => {
      cancel = true;
    };
  }, [username, auth]);

  async function handleFollowToggle() {
    if (componentState.type !== "profile") return;
    const nextAction = componentState.isFollowing ? "unfollow" : "follow";
    setFollowState({ status: "submitting", action: nextAction });
    const response = componentState.isFollowing
      ? await unfollowUser(auth, username)
      : await followUser(auth, username);
    if ("error" in response) {
      setFollowState({ status: "error", action: nextAction, msg: response.error });
      return;
    }

    setComponentState((current) =>
      current.type === "profile"
        ? {
            ...current,
            isFollowing: response.relationship.isFollowing,
            isBlocked: response.relationship.isBlocked,
            hasBlockedYou: response.relationship.hasBlockedYou,
          }
        : current,
    );
    setFollowState({ status: "idle" });
  }

  async function handleBlockToggle() {
    if (componentState.type !== "profile") return;
    const nextAction = componentState.isBlocked ? "unblock" : "block";
    setFollowState({ status: "submitting", action: nextAction });
    const response = componentState.isBlocked
      ? await unblockFollower(auth, auth.username, username)
      : await blockFollower(auth, auth.username, username);
    if ("error" in response) {
      setFollowState({ status: "error", action: nextAction, msg: response.error });
      return;
    }

    setComponentState((current) =>
      current.type === "profile"
        ? {
            ...current,
            isFollowing: response.relationship.isFollowing,
            isBlocked: response.relationship.isBlocked,
            hasBlockedYou: response.relationship.hasBlockedYou,
          }
        : current,
    );
    setFollowState({ status: "idle" });
  }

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

  function convoDisplayName(convo: { participants: DMParticipantInfo[] }): string {
    const others = convo.participants.filter((p) => p.user.username !== user.username);
    if (others.length === 0) return "Just you";
    return others.map((p) => p.user.username).join(", ");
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
          {!isOwnProfile && (
            <div className="horizontalSection">
              <button
                className="secondary narrow"
                disabled={
                  followState.status === "submitting" ||
                  componentState.isBlocked ||
                  componentState.hasBlockedYou
                }
                onClick={(e) => {
                  e.preventDefault();
                  void handleFollowToggle();
                }}
              >
                {followState.status === "submitting" && followState.action === "follow"
                  ? "Following..."
                  : followState.status === "submitting" && followState.action === "unfollow"
                    ? "Unfollowing..."
                    : componentState.isFollowing
                      ? "Unfollow"
                      : "Follow"}
              </button>
              <button
                className="danger narrow"
                disabled={followState.status === "submitting"}
                onClick={(e) => {
                  e.preventDefault();
                  void handleBlockToggle();
                }}
              >
                {followState.status === "submitting" && followState.action === "block"
                  ? "Blocking..."
                  : followState.status === "submitting" && followState.action === "unblock"
                    ? "Unblocking..."
                    : componentState.isBlocked
                      ? "Unblock"
                      : "Block"}
              </button>
            </div>
          )}
          {followState.status === "error" && followState.msg && (
            <p className="error-message">{followState.msg}</p>
          )}
          {componentState.hasBlockedYou && (
            <p className="smallAndGray">This user has blocked you, so you cannot follow them.</p>
          )}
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
          {profileUser?.showAchievements ? (
            <div className="content">
              <div className="spacedSection">
                <h3>Achievements</h3>
                {profileUser === null ? (
                  <div>Loading...</div>
                ) : (
                  <div className="achievement-list" role="list">
                    {/* {ALL_ACHIEVEMENT_LIST?.map((achievement) => {
                      const earned = earnedNames.has(achievement.achievementName);
                      return (
                        <div className="achievement-row" key={achievement.achievementName}>
                          <div
                            className={`achievement-bubble ${earned ? "earned" : "not-earned"}`}
                          />
                          <span className={`achievement-name ${earned ? "" : "dimmed"}`}>
                            {achievement.achievementName}
                          </span>
                        </div>
                      );
                    })} */}
                    {ALL_ACHIEVEMENT_LIST?.filter((achievement) =>
                      earnedNames.has(achievement.achievementName),
                    ).map((achievement) => (
                      <div className="achievement-row" key={achievement.achievementName}>
                        <div className="achievement-bubble earned" />
                        <span className="achievement-name">{achievement.achievementName}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </>
      );
  }
}
