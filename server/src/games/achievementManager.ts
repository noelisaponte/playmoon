import type { GameKey } from "@gamenite/shared";
import type { GameAchievementHandler } from "@gamenite/shared/src/achievement.types.ts";
import { nimAchievementHandler } from "./nimAchievements.ts";
import { guessAchievementHandler } from "./guessAchievements.ts";
import { unoAchievementHandler } from "./unoAchievements.ts";

export const gameAchievementHandlers: { [key in GameKey]: GameAchievementHandler } = {
  nim: nimAchievementHandler,
  guess: guessAchievementHandler,
  uno: unoAchievementHandler,
};
