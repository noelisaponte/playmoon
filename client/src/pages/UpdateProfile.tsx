import { useState, useEffect } from "react";
import useLoginContext from "../hooks/useLoginContext";
import useTimeSince from "../hooks/useTimeSince";
import useEditProfileForm from "../hooks/useEditProfileForm";
import { useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { getUserById, updateUser } from "../services/userService";
import { ALL_ACHIEVEMENT_LIST } from "@gamenite/shared/src/achievement.types.ts";
import { type SafeUserInfo } from "@gamenite/shared";
import { deleteAccount } from "../services/userService";

export default function UpdateProfile() {
  const { user } = useLoginContext();
  const userAuth = useAuth();
  const timeSince = useTimeSince();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { display, setDisplay, password, setPassword, confirm, setConfirm, err, handleSubmit } =
    useEditProfileForm();
  function handleDeleteAccount() {
    deleteAccount(auth).then((result) => {
      if ("error" in result) {
        setDeleteError(result.error);
        return;
      }
      navigate("/login");
    });
  }
  const [userInfo, setUserInfo] = useState<SafeUserInfo | null>(null);
  useEffect(() => {
    getUserById(userAuth, userAuth.username).then((res) => {
      if (!("error" in res)) {
        setUserInfo(res);
      }
    });
  }, [userAuth]);
  const earnedNames = new Set(userInfo?.achievements?.map((a) => a.achievementName) ?? []);
  const showAchievements = userInfo?.showAchievements ?? false;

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
              e.preventDefault();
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
              e.preventDefault();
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
              e.preventDefault();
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
          <button onClick={() => navigate(`/profile/${user.username}/friends`)}>Friends</button>
          <button onClick={() => navigate(`/profile/${user.username}/followers`)}>Followers</button>
          <button onClick={() => navigate(`/profile/${user.username}/following`)}>Following</button>
        </div>
      </div>
      <hr />
      <div className="spacedSection">
        <h3>Delete Account</h3>
        {deleteError && <p className="error-message">{deleteError}</p>}
        {!confirmDelete ? (
          <button
            className="danger narrow"
            onClick={(e) => {
              e.preventDefault();
              setConfirmDelete(true);
            }}
          >
            Delete Account
          </button>
        ) : (
          <div>
            <p style={{ color: "#ef4444" }}>
              Are you sure? This will permanently delete your account and all your data.
            </p>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                className="danger narrow"
                onClick={(e) => {
                  e.preventDefault();
                  handleDeleteAccount();
                }}
              >
                Yes, Delete My Account
              </button>
              <button
                className="secondary narrow"
                onClick={(e) => {
                  e.preventDefault();
                  setConfirmDelete(false);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      <div className="labeled-section">
        <input
          type="checkbox"
          id="showAchievementsToggle"
          checked={showAchievements}
          onChange={async () => {
            const newValue = !showAchievements;
            await updateUser(userAuth, { showAchievements: newValue });

            const res = await getUserById(userAuth, userAuth.username);
            if (!("error" in res)) {
              setUserInfo(res);
            }
          }}
        />
        <label htmlFor="showAchievementsToggle"> Make achievements public </label>
      </div>
      <hr />
      <div className="content">
        <div className="spacedSection">
          <h3>Achievements</h3>
          {userInfo === null ? (
            <div>Loading...</div>
          ) : (
            <div className="achievement-list" role="list">
              {ALL_ACHIEVEMENT_LIST?.map((achievement) => {
                const earned = earnedNames.has(achievement.achievementName);
                return (
                  <div className="achievement-row" key={achievement.achievementName}>
                    <div className={`achievement-bubble ${earned ? "earned" : "not-earned"}`} />
                    <span className={`achievement-name ${earned ? "" : "dimmed"}`}>
                      {achievement.achievementName}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
