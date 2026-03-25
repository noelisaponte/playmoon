import type { SafeUserInfo } from "@gamenite/shared";
import { useEffect, useState } from "react";
import useTimeSince from "../hooks/useTimeSince";
import { followUser, getUserById } from "../services/userService";
import useAuth from "../hooks/useAuth";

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
          )}
        </>
      );
  }
}
