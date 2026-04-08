import "./ConnectionSummaryView.css";
import type { SafeUserInfo } from "@gamenite/shared";
import { NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { UserPlus, UserMinus, Check } from "lucide-react";
import useAuth from "../hooks/useAuth.ts";
import { followUser, unfollowUser, getUserSocialInfoForViewer } from "../services/userService.ts";

/**
 * Summarizes information for a single account connected with the user
 */
export default function ConnectionSummaryView({
  username,
  display,
  allowFollow,
  onSelect,
  selected,
}: SafeUserInfo & { allowFollow: boolean; onSelect?: () => void; selected?: boolean }) {
  const auth = useAuth();
  const isSelf = auth.username === username;
  const [isFollowing, setIsFollowing] = useState<boolean | null>(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isSelf) return;
    getUserSocialInfoForViewer(auth, username).then((res) => {
      if (!("error" in res)) setIsFollowing(res.relationship.isFollowing);
    });
  }, [username, auth, isSelf]);

  async function handleToggle(e: React.MouseEvent) {
    e.preventDefault();
    if (isFollowing === null || submitting) return;
    setSubmitting(true);
    const res = isFollowing ? await unfollowUser(auth, username) : await followUser(auth, username);
    if (!("error" in res)) setIsFollowing(res.relationship.isFollowing);
    setSubmitting(false);
  }

  return (
    <NavLink to={`/profile/${username}`} className="connectionSummary" role="listitem">
      <div className="connection-avatar">{(display ?? username).charAt(0).toUpperCase()}</div>
      <div className="connection-info">
        <span className="connection-display">{display}</span>
        <span className="connection-username">@{username}</span>
      </div>
      {!isSelf && onSelect !== undefined ? (
        <button
          className={`connection-select-btn ${selected ? "selected" : ""}`}
          onClick={(e) => {
            e.preventDefault();
            onSelect();
          }}
          title={selected ? "Remove" : "Add"}
        >
          {selected && <Check size={14} />}
        </button>
      ) : (
        !isSelf &&
        allowFollow &&
        isFollowing !== null && (
          <button
            className={`connection-follow-btn ${isFollowing ? "following" : ""}`}
            onClick={(e) => void handleToggle(e)}
            disabled={submitting}
            title={isFollowing ? "Unfollow" : "Follow"}
          >
            {isFollowing ? <UserMinus size={14} /> : <UserPlus size={14} />}
          </button>
        )
      )}
    </NavLink>
  );
}
