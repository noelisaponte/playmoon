import type { SafeUserInfo } from "@gamenite/shared";
import useTimeSince from "../hooks/useTimeSince";

export default function ProfileCard({ profileData }: { profileData: SafeUserInfo | null }) {
  const timeSince = useTimeSince();
  if (!profileData) return "Please log in again, your session has expired.";
  const initials = (profileData.display ?? profileData.username).charAt(0).toUpperCase();
  return (
    <div className="vp-header">
      <div className="vp-avatar">{initials}</div>
      <div className="vp-identity">
        <span className="vp-display">{profileData.display}</span>
        <span className="vp-username">@{profileData.username}</span>
        <span className="vp-since">Joined {timeSince(profileData.createdAt)}</span>
      </div>
    </div>
  );
}
