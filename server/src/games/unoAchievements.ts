import type { UnoState, UnoCard } from "@gamenite/shared";
import { zUnoMove } from "@gamenite/shared";
import type {
  GameAchievementHandler,
  AchievementInfo,
} from "@gamenite/shared/src/achievement.types.ts";
import {
  uno4draw4s,
  uno4SameColor,
  uno4PlayerGame,
  unoWin,
  unoLose,
} from "@gamenite/shared/src/achievement.types.ts";
/**
 * Helper to find four of the same color card
 * @param hand the hand of the user
 * @returns boolean if the user has 4 of the same color or not
 */
function hasFourSameColor(hand: UnoCard[]): boolean {
  const colorCounts: Record<string, number> = {};
  for (const card of hand) {
    if (card.color) {
      colorCounts[card.color] = (colorCounts[card.color] ?? 0) + 1;
      if (colorCounts[card.color] >= 4) return true;
    }
  }
  return false;
}
/**
 * Helper to check if the user has four draw fours
 * @param hand the current hand of the user
 * @returns boolean if the user has 4 draw fours
 */
function hasFourDrawFours(hand: UnoCard[]): boolean {
  let cardCounts: number = 0;
  for (const card of hand) {
    if (card.type === "wild +4") {
      cardCounts++;
    }
  }
  return cardCounts === 4;
}
/**
 * AchievementHandler to contain the state as well as the move to determine who gets achievements or not
 */
export const unoAchievementHandler: GameAchievementHandler = {
  obtainedAchievements(
    state: unknown,
    move: unknown,
    playerIndex: number,
    moverIndex: number,
  ): AchievementInfo[] {
    const unoState = state as UnoState;
    const achieved: AchievementInfo[] = [];
    const numPlayers = Object.keys(unoState.playerHands).length;
    const myHand = unoState.playerHands[playerIndex];
    if (numPlayers === 4) {
      achieved.push({ ...uno4PlayerGame, completed: true });
    }
    if (hasFourDrawFours(myHand)) {
      achieved.push({ ...uno4draw4s, completed: true });
    }

    if (hasFourSameColor(myHand)) {
      achieved.push({ ...uno4SameColor, completed: true });
    }
    const parsed = zUnoMove.safeParse(move);
    if (parsed.success) {
      const cardIndex = parsed.data[0];
      const moverHand = unoState.playerHands[moverIndex];
      if (cardIndex >= 0 && moverHand.length === 1) {
        if (playerIndex === moverIndex) {
          achieved.push({ ...unoWin, completed: true });
        } else {
          achieved.push({ ...unoLose, completed: true });
        }
      }
    }
    return achieved;
  },
};
