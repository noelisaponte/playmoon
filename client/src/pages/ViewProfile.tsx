import "./ViewProfile.css";
import "./Connections.css";
import type { SafeUserInfo } from "@gamenite/shared";
import type { DMParticipantInfo } from "@gamenite/shared/src/dm.types.ts";
import ConnectionSummaryView from "../components/ConnectionSummaryView";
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
        followers: SafeUserInfo[];
        following: SafeUserInfo[];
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
  const [connectionsTab, setConnectionsTab] = useState<"followers" | "following">("followers");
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
          followers: socialResponse.followers,
          following: socialResponse.following,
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

    setComponentState((current) => {
      if (current.type !== "profile") return current;
      const nowFollowing = response.relationship.isFollowing;
      const updatedFollowers = nowFollowing
        ? [...current.followers, user]
        : current.followers.filter((f) => f.username !== user.username);
      return {
        ...current,
        isFollowing: response.relationship.isFollowing,
        isBlocked: response.relationship.isBlocked,
        hasBlockedYou: response.relationship.hasBlockedYou,
        followers: updatedFollowers,
      };
    });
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
      return <div className="error-message">{componentState.msg}</div>;
    case "waiting":
      return <div className="smallAndGray">Loading...</div>;
    case "profile": {
      const {
        user: profileData,
        isFollowing,
        isBlocked,
        hasBlockedYou,
        followers,
        following,
      } = componentState;
      const initials = (profileData.display ?? profileData.username).charAt(0).toUpperCase();
      const isSubmitting = followState.status === "submitting";

      return (
        <div className="vp-card">
          {/* Header */}
          <div className="vp-header">
            <div className="vp-avatar">{initials}</div>
            <div className="vp-identity">
              <span className="vp-display">{profileData.display}</span>
              <span className="vp-username">@{profileData.username}</span>
              <span className="vp-since">Joined {timeSince(profileData.createdAt)}</span>
            </div>
          </div>

          {/* Actions */}
          {!isOwnProfile && (
            <div className="vp-actions">
              <button
                className="secondary narrow"
                disabled={isSubmitting || isBlocked || hasBlockedYou}
                onClick={(e) => {
                  e.preventDefault();
                  void handleFollowToggle();
                }}
              >
                {isSubmitting &&
                (followState.action === "follow" || followState.action === "unfollow")
                  ? followState.action === "follow"
                    ? "Following..."
                    : "Unfollowing..."
                  : isFollowing
                    ? "Unfollow"
                    : "Follow"}
              </button>

              <button
                className="danger narrow"
                disabled={isSubmitting}
                onClick={(e) => {
                  e.preventDefault();
                  void handleBlockToggle();
                }}
              >
                {isSubmitting &&
                (followState.action === "block" || followState.action === "unblock")
                  ? followState.action === "block"
                    ? "Blocking..."
                    : "Unblocking..."
                  : isBlocked
                    ? "Unblock"
                    : "Block"}
              </button>

              {!showDropdown ? (
                <button className="primary narrow" onClick={handleShowDropdown}>
                  Message
                </button>
              ) : (
                <div className="vp-dm-row">
                  {conversations === null ? (
                    <span className="smallAndGray">Loading...</span>
                  ) : (
                    <>
                      <select
                        value={selectedConvoId}
                        onChange={(e) => setSelectedConvoId(e.target.value)}
                      >
                        <option value="new">New conversation</option>
                        {conversations.map((convo) => (
                          <option key={convo.conversationId} value={convo.conversationId}>
                            {convoDisplayName(convo)}
                          </option>
                        ))}
                      </select>
                      <button className="primary narrow" onClick={handleAdd}>
                        Add
                      </button>
                      <button className="secondary narrow" onClick={() => setShowDropdown(false)}>
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {followState.status === "error" && followState.msg && (
            <p className="error-message">{followState.msg}</p>
          )}
          {hasBlockedYou && <div className="vp-blocked-notice">This user has blocked you.</div>}

          {/* Achievements */}
          {profileUser?.showAchievements && (
            <div className="vp-achievements">
              <div className="vp-section-title">Achievements</div>
              <div className="vp-achievement-grid">
                {ALL_ACHIEVEMENT_LIST?.filter((a) => earnedNames.has(a.achievementName)).map(
                  (a) => (
                    <div className="vp-achievement-pill" key={a.achievementName}>
                      <div className="achievement-bubble earned" />
                      {a.achievementName}
                    </div>
                  ),
                )}
              </div>
            </div>
          )}

          {/* Followers & Following */}
          <div className="connections-section" style={{ margin: 0 }}>
            <div className="connections-tabs">
              {(["followers", "following"] as const).map((tab) => {
                const list = tab === "followers" ? followers : following;
                return (
                  <button
                    key={tab}
                    className={`connections-tab ${connectionsTab === tab ? "active" : ""}`}
                    onClick={() => setConnectionsTab(tab)}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    <span className="connections-tab-count">{list.length}</span>
                  </button>
                );
              })}
            </div>
            <div className="connections-list-container">
              {(connectionsTab === "followers" ? followers : following).length === 0 ? (
                <div className="connections-empty">
                  {connectionsTab === "followers" ? "No followers yet." : "Not following anyone."}
                </div>
              ) : (
                <div className="connections-list" role="list">
                  {(connectionsTab === "followers" ? followers : following).map((u) => (
                    <ConnectionSummaryView key={u.username} {...u} allowFollow={false} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }
  }
}
