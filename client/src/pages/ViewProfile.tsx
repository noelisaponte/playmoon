import type { SafeUserInfo } from "@gamenite/shared";
import { useEffect, useState } from "react";
import useTimeSince from "../hooks/useTimeSince";
import { followUser, getUserById, getUserSocialInfo } from "../services/userService";
import useAuth from "../hooks/useAuth";

interface ViewProfileProps {
  username: string;
}

export default function ViewProfile({ username }: ViewProfileProps) {
  const [componentState, setComponentState] = useState<
    | { type: "waiting" }
    | { type: "error"; msg: string }
    | { type: "profile"; user: SafeUserInfo; isFollowing: boolean }
  >({ type: "waiting" });
  const [followState, setFollowState] = useState<{
    status: "idle" | "submitting" | "following" | "error";
    msg?: string;
  }>({ status: "idle" });
  const timeSince = useTimeSince();
  const auth = useAuth();
  const isOwnProfile = auth.username === username;

  useEffect(() => {
    let cancel = false;
    Promise.all([getUserById(auth, username), getUserSocialInfo(auth.username)])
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
        const isFollowing = socialResponse.following.some((user) => user.username === username);
        setComponentState({ type: "profile", user: profileResponse, isFollowing });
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
    setFollowState({ status: response.relationship.isFollowing ? "following" : "idle" });
    setComponentState((current) =>
      current.type === "profile"
        ? { ...current, isFollowing: response.relationship.isFollowing }
        : current,
    );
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
            <button
              className="secondary narrow"
              disabled={followState.status === "submitting" || followState.status === "following"}
              onClick={(e) => {
                e.preventDefault();
                void handleFollow();
              }}
            >
              {followState.status === "following"
                ? "Following"
                : followState.status === "submitting"
                  ? "Following..."
                  : "Follow"}
            </button>
          )}
          {followState.status === "error" && followState.msg && (
            <p className="error-message">{followState.msg}</p>
          )}
        </>
      );
  }
}
