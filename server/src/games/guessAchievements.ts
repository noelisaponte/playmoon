import type { GuessState } from "@gamenite/shared";
import type {
  GameAchievementHandler,
  AchievementInfo,
} from "@gamenite/shared/src/achievement.types.ts";
import { guessPlay, guessWin, guessLose } from "@gamenite/shared/src/achievement.types.ts";
/**
 * Achievement handler for numberGuesser game
 */
export const guessAchievementHandler: GameAchievementHandler = {
  obtainedAchievements(
    state: unknown,
    move: unknown,
    playerIndex: number,
    moverIndex: number,
  ): AchievementInfo[] {
    const guessState = state as GuessState;
    const achieved: AchievementInfo[] = [];
    if (playerIndex === moverIndex) {
      achieved.push({ ...guessPlay, completed: true });
    }

    const simulatedGuesses = [...guessState.guesses];
    simulatedGuesses[moverIndex] = move as number;
    const allGuessed = simulatedGuesses.every((g) => g !== null);
    if (!allGuessed) return achieved;

    const guesses = simulatedGuesses;
    const playerGuess = guesses[playerIndex];
    const playerDistance = Math.abs(playerGuess - guessState.secret);

    const closestDistance = Math.min(...guesses.map((g) => Math.abs(g - guessState.secret)));

    if (playerDistance === closestDistance) {
      achieved.push({ ...guessWin, completed: true });
    } else {
      achieved.push({ ...guessLose, completed: true });
    }
    return achieved;
  },
};
