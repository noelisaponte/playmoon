import { useState, useEffect } from "react";
import useLoginContext from "../hooks/useLoginContext";
import useTimeSince from "../hooks/useTimeSince";
import useEditProfileForm from "../hooks/useEditProfileForm";
import { useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { getUserById, updateUser, deleteAccount } from "../services/userService";
import { ALL_ACHIEVEMENT_LIST } from "@gamenite/shared/src/achievement.types.ts";
import { type SafeUserInfo } from "@gamenite/shared";
import "./UpdateProfile.css";
import Connections from "./Connections.tsx";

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
    deleteAccount(userAuth).then((result) => {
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
    <div className="content spacedSection">
      {" "}
      <form className=" spacedSection" onSubmit={handleSubmit}>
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
        {err && <p className="error-message">{err}</p>}
        <div>
          <button className="primary narrow">Submit</button>
        </div>
        <div className="smallAndGray">After updating your profile, you will be logged out</div>
      </form>
      <hr />
      <div style={{ margin: "-2%" }}>
        <Connections />
      </div>
      <hr />
      {/* achievements */}
      <label className="toggle-row" htmlFor="showAchievementsToggle">
        <span className="toggle-label">Make achievements public</span>
        <span className={`toggle-track ${showAchievements ? "on" : ""}`}>
          <input
            type="checkbox"
            id="showAchievementsToggle"
            checked={showAchievements}
            style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
            onChange={async () => {
              const newValue = !showAchievements;
              await updateUser(userAuth, { showAchievements: newValue });
              const res = await getUserById(userAuth, userAuth.username);
              if (!("error" in res)) setUserInfo(res);
            }}
          />
          <span className="toggle-thumb" />
        </span>
      </label>
      <hr />
      <div className="spacedSection">
        <h3>Delete Account</h3>
        {deleteError && <p className="error-message">{deleteError}</p>}
        <div>
          {" "}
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
        </div>
      </div>
    </div>
  );
}
