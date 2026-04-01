import { describe, it, expect } from "vitest";
import { guessAchievementHandler } from "../../src/games/guessAchievements.ts";

describe("guessAchievementHandler", () => {
  describe("guessPlay achievement", () => {
    it("should award guessPlay to the mover", () => {
      const state = { secret: 50, guesses: [null, null] };
      const achievements = guessAchievementHandler.obtainedAchievements(state, 42, 0, 0);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Play a game of Guessgame", completed: true }),
      );
    });

    it("should not award guessPlay to non-movers", () => {
      const state = { secret: 50, guesses: [null, null] };
      const achievements = guessAchievementHandler.obtainedAchievements(state, 42, 1, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Play a game of Guessgame" }),
      );
    });
  });

  describe("guessWin achievement", () => {
    it("should award guessWin to the closest guesser when all have guessed", () => {
      const state = { secret: 50, guesses: [48, null] };
      const achievements = guessAchievementHandler.obtainedAchievements(state, 90, 0, 1);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of Guessgame", completed: true }),
      );
    });

    it("should not award guessWin before all players have guessed", () => {
      const state = { secret: 50, guesses: [null, null, null] };
      const achievements = guessAchievementHandler.obtainedAchievements(state, 48, 0, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of Guessgame" }),
      );
    });

    it("should award guessWin to both players if they tie", () => {
      const state = { secret: 50, guesses: [45, null] };
      const achPlayer0 = guessAchievementHandler.obtainedAchievements(state, 55, 0, 1);
      const achPlayer1 = guessAchievementHandler.obtainedAchievements(state, 55, 1, 1);
      expect(achPlayer0).toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of Guessgame" }),
      );
      expect(achPlayer1).toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of Guessgame" }),
      );
    });
  });

  describe("guessLose achievement", () => {
    it("should award guessLose to the farthest guesser when all have guessed", () => {
      const state = { secret: 50, guesses: [48, null] };
      const achievements = guessAchievementHandler.obtainedAchievements(state, 90, 1, 1);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Lose a game of Guessgame", completed: true }),
      );
    });

    it("should not award guessLose before all players have guessed", () => {
      const state = { secret: 50, guesses: [null, null, null] };
      const achievements = guessAchievementHandler.obtainedAchievements(state, 90, 0, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Lose a game of Guessgame" }),
      );
    });
  });
});
