import "../pages/Achievements.css";
import { ALL_ACHIEVEMENT_LIST } from "@gamenite/shared/src/achievement.types.ts";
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

interface Props {
  earnedNames: Set<string>;
}

export default function AchievementGrid({ earnedNames }: Props) {
  const groups = groupAchievements(ALL_ACHIEVEMENT_LIST ?? []);

  return (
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
  );
}
