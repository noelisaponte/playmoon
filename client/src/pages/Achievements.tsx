import "./Achievements.css";
import { ALL_ACHIEVEMENT_LIST } from "@gamenite/shared/src/achievement.types.ts";
import { useEffect, useState } from "react";
import useAuth from "../hooks/useAuth.ts";
import { getUserById } from "../services/userService.ts";
import type { SafeUserInfo } from "@gamenite/shared";

export default function AchievementList() {
  const auth = useAuth();
  const [userInfo, setUserInfo] = useState<SafeUserInfo | null>(null);
  useEffect(() => {
    getUserById(auth, auth.username).then((res) => {
      if (!("error" in res)) {
        setUserInfo(res);
      }
    });
  }, [auth]);
  const earnedNames = new Set(userInfo?.achievements?.map((a) => a.achievementName) ?? []);

  return (
    <div className="content">
      <div className="spacedSection">
        <h2>Achievements</h2>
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
  );
}
