import type { NimState } from "@gamenite/shared";
import type {
  GameAchievementHandler,
  AchievementInfo,
} from "@gamenite/shared/src/achievement.types.ts";
import { nimLose, nimWin, nimPlay } from "@gamenite/shared/src/achievement.types.ts";

export const nimAchievementHandler: GameAchievementHandler = {
  obtainedAchievements(
    state: unknown,
    move: unknown,
    playerIndex: number,
    moverIndex: number,
  ): AchievementInfo[] {
    const nimState = state as NimState;
    const achieved: AchievementInfo[] = [];
    if (playerIndex === moverIndex) {
      achieved.push({ ...nimPlay, completed: true });
    }
    const nimMove = move as number;
    const remainingAfterMove = nimState.remaining - nimMove;

    if (remainingAfterMove === 0) {
      if (playerIndex === moverIndex) {
        achieved.push({ ...nimLose, completed: true });
      } else {
        achieved.push({ ...nimWin, completed: true });
      }
    }
    return achieved;
  },
};
