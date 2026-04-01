import "./ConnectionSummaryView.css";
import type { SafeUserInfo } from "@gamenite/shared";
import { NavLink } from "react-router-dom";

/**
 * Summarizes information for a single account connected with the user
 */
export default function ConnectionSummaryView({ username, display, createdAt }: SafeUserInfo) {
  return (
    <div className="connectionSummary" role="listitem">
      <NavLink to={`/profile/${username}`} className="mid">
        {username}
      </NavLink>
    </div>
  );
}
