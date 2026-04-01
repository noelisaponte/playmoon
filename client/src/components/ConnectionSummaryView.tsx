import "./ConnectionSummaryView.css";
import type { SafeUserInfo } from "@gamenite/shared";
import { NavLink } from "react-router-dom";

/**
 * Summarizes information for a single account connected with the user
 */
export default function ConnectionSummaryView({ username, display, createdAt }: SafeUserInfo) {
  //   const timeSince = useTimeSince();
  //   const navigate = useNavigate();
  //   const numPlayers = players.length;
  return (
    <div className="connectionSummary" role="listitem">
      {/* <div className="stats" onClick={() => navigate(`/game/${gameId}`)}>
        {status}
        {status !== "done" && `, ${numPlayers} player${numPlayers === 1 ? "" : "s"}`}
      </div> */}
      <NavLink to={`/profile/${username}`} className="mid">
        {username}
      </NavLink>
    </div>
  );
}
