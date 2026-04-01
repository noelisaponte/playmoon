import { describe, it, expect } from "vitest";
import { nimAchievementHandler } from "../../src/games/nimAchievements.ts";

describe("nimAchievementHandler", () => {
  describe("nimPlay achievement", () => {
    it("should award nimPlay to the mover", () => {
      const state = { remaining: 21, nextPlayer: 0 };
      const achievements = nimAchievementHandler.obtainedAchievements(state, 2, 0, 0);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Play a game of nim", completed: true }),
      );
    });

    it("should not award nimPlay to non-movers", () => {
      const state = { remaining: 21, nextPlayer: 0 };
      const achievements = nimAchievementHandler.obtainedAchievements(state, 2, 1, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Play a game of nim" }),
      );
    });
  });

  describe("nimLose achievement", () => {
    it("should award nimLose to the player who takes the last token", () => {
      const state = { remaining: 1, nextPlayer: 0 };
      const achievements = nimAchievementHandler.obtainedAchievements(state, 1, 0, 0);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Lose a game of nim", completed: true }),
      );
    });

    it("should not award nimLose when tokens remain", () => {
      const state = { remaining: 5, nextPlayer: 0 };
      const achievements = nimAchievementHandler.obtainedAchievements(state, 2, 0, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Lose a game of nim" }),
      );
    });
  });

  describe("nimWin achievement", () => {
    it("should award nimWin to the non-mover when the last token is taken", () => {
      const state = { remaining: 1, nextPlayer: 0 };
      const achievements = nimAchievementHandler.obtainedAchievements(state, 1, 1, 0);
      expect(achievements).toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of nim", completed: true }),
      );
    });

    it("should not award nimWin when tokens remain", () => {
      const state = { remaining: 5, nextPlayer: 0 };
      const achievements = nimAchievementHandler.obtainedAchievements(state, 2, 1, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of nim" }),
      );
    });

    it("should not award nimWin to the mover who took the last token", () => {
      const state = { remaining: 1, nextPlayer: 0 };
      const achievements = nimAchievementHandler.obtainedAchievements(state, 1, 0, 0);
      expect(achievements).not.toContainEqual(
        expect.objectContaining({ achievementName: "Win a game of nim" }),
      );
    });
  });
});
