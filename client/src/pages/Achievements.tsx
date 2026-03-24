import "./AchievementList.css";
import useLoginContext from "../hooks/useLoginContext.ts";
import { achievementList } from "@gamenite/shared/src/achievement.types.ts";

export default function AchievementList() {
  const { user } = useLoginContext();

  const earnedNames = new Set(
    user.achievements?.map((a) => a.achievementName) ?? [],
  );

  return (
    <div className="content">
      <div className="spacedSection">
        <h2>Achievements</h2>
        <div className="achievement-list" role="list">
          {achievementList?.map((achievement) => {
            const earned = earnedNames.has(achievement.achievementName);
            return (
              <div className="achievement-row" key={achievement.achievementName}>
                <div className={`achievement-bubble ${earned ? "earned" : "not-earned"}`} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}