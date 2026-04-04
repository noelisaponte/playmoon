import { useEffect, useState } from "react";
import useConnectionList from "../hooks/useConnectionList.ts";
import ConnectionSummaryView from "../components/ConnectionSummaryView.tsx";
import useAuth from "../hooks/useAuth.ts";
import type { SafeUserInfo } from "@gamenite/shared";
import { detectNewFollowers, markFollowersSeen } from "../hooks/useNewFollowers.ts";
import "./Connections.css";

type Tab = "friends" | "followers" | "following";

const TABS: { key: Tab; label: string }[] = [
  { key: "friends", label: "Friends" },
  { key: "followers", label: "Followers" },
  { key: "following", label: "Following" },
];

function count(list: { message: string } | SafeUserInfo[]): number | null {
  return "message" in list ? null : list.length;
}

export default function Connections() {
  const [activeTab, setActiveTab] = useState<Tab>("friends");
  const user = useAuth();

  const friends = useConnectionList(user.username, "friends");
  const followers = useConnectionList(user.username, "followers");
  const following = useConnectionList(user.username, "following");

  // Detect new followers whenever the list loads
  useEffect(() => {
    if (!("message" in followers)) {
      detectNewFollowers(
        user.username,
        followers.map((f) => f.username),
      );
    }
  }, [followers, user.username]);

  function handleTabClick(key: Tab) {
    setActiveTab(key);
    if (key === "followers" && !("message" in followers)) {
      markFollowersSeen(
        user.username,
        followers.map((f) => f.username),
      );
    }
  }

  const lists = { friends, followers, following };
  const counts = {
    friends: count(friends),
    followers: count(followers),
    following: count(following),
  };

  const activeList = lists[activeTab];

  return (
    <div className="connections-section">
      <div className="connections-tabs">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            className={`connections-tab ${activeTab === key ? "active" : ""}`}
            onClick={() => handleTabClick(key)}
          >
            {label}
            {counts[key] !== null && <span className="connections-tab-count">{counts[key]}</span>}
          </button>
        ))}
      </div>
      <div className="connections-list-container">
        {"message" in activeList ? (
          <div className="connections-empty">{activeList.message}</div>
        ) : (
          <div className="connections-list" role="list">
            {activeList.map((u) => (
              <ConnectionSummaryView key={u.username} {...u} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
