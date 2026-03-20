// import { useState, useEffect } from "react";
import { useState } from "react";
import useLoginContext from "../hooks/useLoginContext";
import useTimeSince from "../hooks/useTimeSince";
import useEditProfileForm from "../hooks/useEditProfileForm";
// import type { UserFollowingInfo } from "@gamenite/shared";
// import { getUserSocialInfo } from "../services/userService";
import { useNavigate } from "react-router-dom";

export default function UpdateProfile() {
  // const { user, pass } = useLoginContext();
  const { user } = useLoginContext();
  const timeSince = useTimeSince();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  //const [activeTab, _setActiveTab] = useState<"followers" | "following" | "friends">("friends");
  // const [followingState, setFollowingState] = useState<
  //   | { type: "waiting" }
  //   | { type: "error"; msg: string }
  //   | { type: "loaded"; social: UserFollowingInfo; pending: string | null; error?: string }
  // >({ type: "waiting" });
  // console.log(followingState);
  const { display, setDisplay, password, setPassword, confirm, setConfirm, err, handleSubmit } =
    useEditProfileForm();
  // useEffect(() => {
  //   let cancel = false;
  //   getUserSocialInfo(user.username)
  //     .then((response) => {
  //       if (cancel) return;
  //       if ("error" in response) {
  //         setFollowingState({ type: "error", msg: response.error });
  //       } else {
  //         setFollowingState({ type: "loaded", social: response, pending: null });
  //       }
  //     })
  //     .catch((error) => {
  //       if (cancel) return;
  //       setFollowingState({ type: "error", msg: `${error}` });
  //     });

  //   return () => {
  //     cancel = true;
  //   };
  // }, [pass, user.username]);

  // async function changeFollower(
  //   followerUsername: string,
  //   action: typeof removeFollower | typeof blockFollower,
  // ) {
  //   if (followingState.type !== "loaded") return;
  //   setFollowingState({ ...followingState, pending: followerUsername, error: undefined });
  //   const response = await action(
  //     { username: user.username, password: pass },
  //     user.username,
  //     followerUsername,
  //   );
  //   if ("error" in response) {
  //     setFollowingState({ ...followingState, pending: null, error: response.error });
  //     return;
  //   }
  //   setFollowingState({ type: "loaded", social: response, pending: null });
  // }
  return (
    <form className="content spacedSection" onSubmit={handleSubmit}>
      <h2>Profile</h2>
      <div>
        <h3>General information</h3>
        <ul>
          <li>Username: {user.username}</li>
          <li>Account created {timeSince(user.createdAt)}</li>
        </ul>
      </div>
      <hr />
      <div className="spacedSection">
        <h3>Display name</h3>
        <div style={{ display: "flex", flexDirection: "row", gap: "0.5rem" }}>
          <input
            className="widefill notTooWide"
            value={display}
            onChange={(e) => setDisplay(e.target.value)}
          />
          <button
            className="secondary narrow"
            onClick={(e) => {
              e.preventDefault(); // Don't submit form
              setDisplay(user.display);
            }}
          >
            Reset
          </button>
        </div>
      </div>
      <hr />
      <div className="spacedSection">
        <h3>Reset password</h3>
        <div style={{ display: "flex", flexDirection: "row", gap: "0.5rem" }}>
          <input
            type={showPass ? "input" : "password"}
            className="widefill notTooWide"
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            className="secondary narrow"
            onClick={(e) => {
              e.preventDefault(); // Don't submit form
              setPassword("");
              setConfirm("");
            }}
          >
            Reset
          </button>
          <button
            className="secondary narrow"
            aria-label="Toggle show password"
            onClick={(e) => {
              e.preventDefault(); // Don't submit form
              setShowPass((v) => !v);
            }}
          >
            {showPass ? "Hide" : "Reveal"}
          </button>
        </div>
        <div style={{ display: "flex", flexDirection: "row", gap: "0.5rem" }}>
          <input
            type={showPass ? "input" : "password"}
            className="widefill notTooWide"
            placeholder="Confirm new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
      </div>
      <hr />
      {err && <p className="error-message">{err}</p>}
      <div>
        <button className="primary narrow">Submit</button>
      </div>
      <div className="smallAndGray">After updating your profile, you will be logged out</div>
      <hr />
      <div className="spacedSection">
        <h3>Connections</h3>
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
          <button
            //className={activeTab === "friends" ? "primary narrow" : "secondary narrow"}
            onClick={() => navigate(`/profile/${user.username}/friends`)}
          >
            Friends
          </button>
          <button
            //className={activeTab === "followers" ? "primary narrow" : "secondary narrow"}
            onClick={() => navigate(`/profile/${user.username}/followers`)}
          >
            Followers
          </button>
          <button
            //className={activeTab === "following" ? "primary narrow" : "secondary narrow"}
            onClick={() => navigate(`/profile/${user.username}/following`)}
          >
            Following
          </button>
        </div>
      </div>
    </form>
  );
}
