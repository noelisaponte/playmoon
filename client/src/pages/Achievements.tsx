import "./Achievements.css";
import { ALL_ACHIEVEMENT_LIST } from "@gamenite/shared/src/achievement.types.ts";
import { useEffect, useState } from "react";
import useAuth from "../hooks/useAuth.ts";
import { getUserById } from "../services/userService.ts";
import type { SafeUserInfo } from "@gamenite/shared";
import AchievementGrid from "../components/AchievementGrid.tsx";

export default function AchievementList() {
  const auth = useAuth();
  const [userInfo, setUserInfo] = useState<SafeUserInfo | null>(null);
  useEffect(() => {
    getUserById(auth, auth.username).then((res) => {
      if (!("error" in res)) setUserInfo(res);
    });
  }, [auth]);

  const achievements = userInfo?.achievements ?? [];
  const earnedNames = new Set<string>(achievements.map((a) => a.achievementName));

  const earnedCount = (ALL_ACHIEVEMENT_LIST ?? []).filter((a) =>
    earnedNames.has(a.achievementName),
  ).length;
  const totalCount = (ALL_ACHIEVEMENT_LIST ?? []).length;

  return (
    <div className="content">
      <div className="achievements-header">
        <h2>Achievements</h2>
        {userInfo !== null && (
          <div className="achievements-progress">
            <div className="achievements-progress-bar">
              <div
                className="achievements-progress-fill"
                style={{ width: `${(earnedCount / totalCount) * 100}%` }}
              />
            </div>
            <span className="achievements-progress-label">
              {earnedCount} / {totalCount} unlocked
            </span>
          </div>
        )}
      </div>

      {userInfo === null ? (
        <div>Loading...</div>
      ) : (
        <AchievementGrid earnedNames={earnedNames} />
      )}
    </div>
  );
}
