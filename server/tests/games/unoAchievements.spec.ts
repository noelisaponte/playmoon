import { describe, it, expect } from "vitest";
import { unoAchievementHandler } from "../../src/games/unoAchievements.ts";
import type { UnoState, UnoCard } from "@gamenite/shared";

function makeCard(type: string, color?: string, number?: number): UnoCard {
  return { type, color: color ?? null, number: number ?? null } as UnoCard;
}

function makeState(overrides: Partial<UnoState> = {}): UnoState {
  return {
    drawPile: [],
    discardPile: [makeCard("normal", "red", 5)],
    playerHands: {
      0: [makeCard("normal", "red", 1), makeCard("normal", "blue", 2)],
      1: [makeCard("normal", "green", 3), makeCard("normal", "yellow", 4)],
    },
    nextPlayer: 0,
    direction: "cw",
    color: "red",
    number: 5,
    ...overrides,
  };
}

describe("unoAchievementHandler", () => {
  describe("uno4PlayerGame achievement", () => {
    it("should award when there are 4 players", () => {
      const state = makeState({
        playerHands: {
          0: [makeCard("normal", "red", 1)],
          1: [makeCard("normal", "red", 2)],
          2: [makeCard("normal", "red", 3)],
          3: [makeCard("normal", "red", 4)],
        },
      });
      const achievements = unoAchievementHandler.obtainedAchievements(state, [0], 0, 0);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Be in a game of 4 players in UNO" }),
      );
    });

    it("should not award when there are fewer than 4 players", () => {
      const state = makeState();
      const achievements = unoAchievementHandler.obtainedAchievements(state, [0], 0, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Be in a game of 4 players in UNO" }),
      );
    });
  });

  describe("uno4draw4s achievement", () => {
    it("should award when a player has 4 wild +4 cards", () => {
      const state = makeState({
        playerHands: {
          0: [
            makeCard("wild +4"),
            makeCard("wild +4"),
            makeCard("wild +4"),
            makeCard("wild +4"),
            makeCard("normal", "red", 1),
          ],
          1: [makeCard("normal", "red", 2)],
        },
      });
      const achievements = unoAchievementHandler.obtainedAchievements(state, [4], 0, 0);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Have a hand containing 4 draw 4s in UNO" }),
      );
    });

    it("should not award when a player has fewer than 4 wild +4 cards", () => {
      const state = makeState({
        playerHands: {
          0: [makeCard("wild +4"), makeCard("wild +4"), makeCard("normal", "red", 1)],
          1: [makeCard("normal", "red", 2)],
        },
      });
      const achievements = unoAchievementHandler.obtainedAchievements(state, [0], 0, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Have a hand containing 4 draw 4s in UNO" }),
      );
    });
  });

  describe("uno4SameColor achievement", () => {
    it("should award when a player has 4 cards of the same color", () => {
      const state = makeState({
        playerHands: {
          0: [
            makeCard("normal", "red", 1),
            makeCard("normal", "red", 2),
            makeCard("normal", "red", 3),
            makeCard("normal", "red", 4),
          ],
          1: [makeCard("normal", "blue", 1)],
        },
      });
      const achievements = unoAchievementHandler.obtainedAchievements(state, [0], 0, 0);
      expect(achievements).toContainEqual(
        expect.objectContaining({
          achievementName: "Have a hand containing 4 of the same color in UNO",
        }),
      );
    });

    it("should not count wild cards toward color count", () => {
      const state = makeState({
        playerHands: {
          0: [
            makeCard("normal", "red", 1),
            makeCard("normal", "red", 2),
            makeCard("wild"),
            makeCard("wild"),
          ],
          1: [makeCard("normal", "blue", 1)],
        },
      });
      const achievements = unoAchievementHandler.obtainedAchievements(state, [0], 0, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({
          achievementName: "Have a hand containing 4 of the same color in UNO",
        }),
      );
    });
  });

  describe("unoWin achievement", () => {
    it("should award unoWin to the mover when they play their last card", () => {
      const state = makeState({
        playerHands: {
          0: [makeCard("normal", "red", 1)],
          1: [makeCard("normal", "blue", 2), makeCard("normal", "green", 3)],
        },
      });
      const achievements = unoAchievementHandler.obtainedAchievements(state, [0], 0, 0);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of UNO", completed: true }),
      );
    });

    it("should not award unoWin when the mover has more than 1 card", () => {
      const state = makeState();
      const achievements = unoAchievementHandler.obtainedAchievements(state, [0], 0, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of UNO" }),
      );
    });

    it("should not award unoWin when the mover draws a card", () => {
      const state = makeState({
        playerHands: {
          0: [makeCard("normal", "red", 1)],
          1: [makeCard("normal", "blue", 2)],
        },
      });
      // -1 means drawing a card
      const achievements = unoAchievementHandler.obtainedAchievements(state, [-1], 0, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of UNO" }),
      );
    });
  });

  describe("unoLose achievement", () => {
    it("should award unoLose to non-movers when someone plays their last card", () => {
      const state = makeState({
        playerHands: {
          0: [makeCard("normal", "red", 1)],
          1: [makeCard("normal", "blue", 2), makeCard("normal", "green", 3)],
        },
      });
      const achievements = unoAchievementHandler.obtainedAchievements(state, [0], 1, 0);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Lose a game of UNO", completed: true }),
      );
    });

    it("should not award unoLose when the game is not ending", () => {
      const state = makeState();
      const achievements = unoAchievementHandler.obtainedAchievements(state, [0], 1, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Lose a game of UNO" }),
      );
    });
  });
});
