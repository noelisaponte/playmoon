import "./Achievements.css";
import { ALL_ACHIEVEMENT_LIST } from "@gamenite/shared/src/achievement.types.ts";
import { useEffect, useState } from "react";
import useAuth from "../hooks/useAuth.ts";
import { getUserById } from "../services/userService.ts";
import type { SafeUserInfo } from "@gamenite/shared";
import type { AchievementInfo } from "@gamenite/shared/src/achievement.types.ts";

const GAME_GROUPS: { label: string; key: string }[] = [
  { label: "UNO", key: "UNO" },
  { label: "Guessgame", key: "Guessgame" },
  { label: "Nim", key: "nim" },
];

function groupAchievements(list: AchievementInfo[]): Record<string, AchievementInfo[]> {
  const groups: Record<string, AchievementInfo[]> = {};
  for (const g of GAME_GROUPS) groups[g.key] = [];
  for (const a of list) {
    const group = GAME_GROUPS.find((g) => a.achievementName.includes(g.key));
    if (group) groups[group.key].push(a);
  }
  return groups;
}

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
  const groups = groupAchievements(ALL_ACHIEVEMENT_LIST ?? []);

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
        <div className="achievements-grid">
          {GAME_GROUPS.map(({ label, key }) => (
            <div className="achievement-card" key={key}>
              <div className="achievement-card-title">{label}</div>
              <div className="achievement-card-list" role="list">
                {groups[key].map((achievement) => {
                  const earned = earnedNames.has(achievement.achievementName);
                  return (
                    <div
                      className={`achievement-row ${earned ? "earned" : ""}`}
                      key={achievement.achievementName}
                      role="listitem"
                    >
                      <div className={`achievement-bubble ${earned ? "earned" : "not-earned"}`} />
                      <span className="achievement-name">{achievement.achievementName}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
