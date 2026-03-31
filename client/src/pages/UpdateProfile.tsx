import { useState } from "react";
import useLoginContext from "../hooks/useLoginContext";
import useTimeSince from "../hooks/useTimeSince";
import useEditProfileForm from "../hooks/useEditProfileForm";
import { useNavigate } from "react-router-dom";
//import useAuth from "../hooks/useAuth";
//import { getUserById, updateUser } from "../services/userService";

export default function UpdateProfile() {
  const { user } = useLoginContext();
  //const userAuth = useAuth();
  const timeSince = useTimeSince();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  const { display, setDisplay, password, setPassword, confirm, setConfirm, err, handleSubmit } =
    useEditProfileForm();
  //const [showAchievements, setShowAchievements] = useState(false);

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
      {/* <hr />
      <div className="spacedSection">
        <h3>Achievements</h3>
        <button
          onClick={async (e) => {
            e.preventDefault();

            const userInfo = await getUserById(userAuth, userAuth.username);
            if ("error" in userInfo) {
              return 0;
            }
            if (userInfo.showAchievements) {
              return 1;
            } // display users achievements
          }}
        />
        <div className="labeled-section">
          <input
            type="checkbox"
            id="showAchievementsToggle"
            checked={showAchievements}
            onChange={async () => {
              setShowAchievements((prevShowAchievements) => !prevShowAchievements);
              await updateUser(userAuth, { showAchievements: showAchievements });
            }}
          />
          <label htmlFor="showAchievementsToggle">Show Achievements</label>
        </div>
      </div> */}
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
    </form>
  );
}
