import "./FollowerSummaryView.css";
import type { UserFollowingInfo } from "@gamenite/shared";
import { NavLink } from "react-router-dom";

/**
 * Summarizes information for a single follower as part of a user's list of followers
 */
export default function FollowerSummaryView({
  user,
  followers,
  following,
  relationship,
  friends,
}: UserFollowingInfo) {
  //   const timeSince = useTimeSince();
  //   const navigate = useNavigate();
  //   const numPlayers = players.length;
  return (
    <div className="followerSummary" role="listitem">
      {/* <div className="stats" onClick={() => navigate(`/game/${gameId}`)}>
        {status}
        {status !== "done" && `, ${numPlayers} player${numPlayers === 1 ? "" : "s"}`}
      </div> */}
      <NavLink to={`/profile/${user.username}`} className="mid">
        {user.username}
      </NavLink>
    </div>
  );
}
