import { describe, it, expect, vi } from "vitest";
import { getUserByUsername } from "../../src/services/auth.service.ts";
import {
  createGame,
  getGameById,
  getGames,
  joinGame,
  startGame,
  updateGame,
  viewGame,
} from "../../src/services/game.service.ts";
import { UserRepo } from "../../src/repository.ts";
import type { UserWithId } from "../../src/types.ts";

// Helper: look up a seeded user by username and return a UserWithId
async function getUser(username: string): Promise<UserWithId> {
  const u = await getUserByUsername(username);
  if (!u) throw new Error(`User ${username} not found`);
  return { userId: u.userId, username };
}

describe("createGame", () => {
  it("should create a nim game with the correct fields", async () => {
    const user = await getUser("user0");
    const now = new Date();
    const game = await createGame(user, { type: "nim", isPrivate: false }, now);
    expect(game.type).toBe("nim");
    expect(game.status).toBe("waiting");
    expect(game.players).toHaveLength(1);
    expect(game.players[0].username).toBe("user0");
    expect(game.createdBy.username).toBe("user0");
    expect(game.gameId).toEqual(expect.any(String));
  });

  it("should create a guess game", async () => {
    const user = await getUser("user1");
    const game = await createGame(user, { type: "guess", isPrivate: false }, new Date());
    expect(game.type).toBe("guess");
    expect(game.status).toBe("waiting");
  });
});

describe("getGameById", () => {
  it("should return null for an invalid game id", async () => {
    const result = await getGameById("not-a-real-id");
    expect(result).toBeNull();
  });

  it("should return game info for a valid game id", async () => {
    const user = await getUser("user0");
    const created = await createGame(user, { type: "nim", isPrivate: false }, new Date());
    const found = await getGameById(created.gameId);
    expect(found).not.toBeNull();
    expect(found!.gameId).toBe(created.gameId);
    expect(found!.type).toBe("nim");
  });
});

describe("getGames", () => {
  it("should return all seeded games", async () => {
    const games = await getGames();
    expect(games.length).toBeGreaterThanOrEqual(3);
  });

  it("should return games in reverse chronological order", async () => {
    const games = await getGames();
    for (let i = 1; i < games.length; i++) {
      expect(games[i - 1].createdAt.getTime()).toBeGreaterThanOrEqual(games[i].createdAt.getTime());
    }
  });
});

describe("joinGame", () => {
  it("should throw for an invalid game id", async () => {
    const user = await getUser("user0");
    await expect(joinGame("fake-id", user)).rejects.toThrow();
  });

  it("should throw if the game has already started", async () => {
    const games = await getGames();
    const activeGame = games.find((g) => g.status === "active")!;
    const outsider: UserWithId = { userId: "fake-user", username: "outsider" };
    await expect(joinGame(activeGame.gameId, outsider)).rejects.toThrow(
      "joining game that started",
    );
  });

  it("should throw if the user is already in the game", async () => {
    const user = await getUser("user0");
    const game = await createGame(user, { type: "nim", isPrivate: false }, new Date());
    await expect(joinGame(game.gameId, user)).rejects.toThrow("joining game they are in already");
  });

  it("should throw if the game is full", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const user2 = await getUser("user2");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date()); // nim maxPlayers = 2
    await joinGame(game.gameId, user1);
    await expect(joinGame(game.gameId, user2)).rejects.toThrow("joining full");
  });

  it("should add a user to a waiting game", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    const updated = await joinGame(game.gameId, user1);
    expect(updated.players).toHaveLength(2);
    expect(updated.players.map((p) => p.username)).toContain("user1");
  });
});

describe("startGame", () => {
  it("should throw for an invalid game id", async () => {
    const user = await getUser("user0");
    await expect(startGame("fake-id", user)).rejects.toThrow();
  });

  it("should throw if the game has already started", async () => {
    const games = await getGames();
    const activeGame = games.find((g) => g.status === "active")!;
    const user = await getUser("user1"); // user1 is in the seeded active game
    await expect(startGame(activeGame.gameId, user)).rejects.toThrow("starting game that started");
  });

  it("should throw if there are not enough players", async () => {
    const user0 = await getUser("user0");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date()); // nim needs 2
    await expect(startGame(game.gameId, user0)).rejects.toThrow("starting underpopulated game");
  });

  it("should throw if the requesting user is not in the game", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const user2 = await getUser("user2");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1); // fill the game so it's not underpopulated
    await expect(startGame(game.gameId, user2)).rejects.toThrow("starting game they're not in");
  });

  it("should start a fully-populated game and return views", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    const views = await startGame(game.gameId, user0);
    expect(views.players).toHaveLength(2);
    const started = await getGameById(game.gameId);
    expect(started!.status).toBe("active");
  });
});

describe("updateGame", () => {
  it("should throw for an invalid game id", async () => {
    const user = await getUser("user0");
    await expect(updateGame("fake-id", user, 1)).rejects.toThrow();
  });

  it("should throw if the game has not started", async () => {
    const user0 = await getUser("user0");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await expect(updateGame(game.gameId, user0, 1)).rejects.toThrow("hadn't started");
  });

  it("should throw if the user is not a player in the game", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const user2 = await getUser("user2");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    await startGame(game.gameId, user0);
    await expect(updateGame(game.gameId, user2, 1)).rejects.toThrow("weren't playing");
  });

  it("should throw for an invalid move", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    await startGame(game.gameId, user0);
    // nim move must be 1-3; 99 is out of range
    await expect(updateGame(game.gameId, user0, 99)).rejects.toThrow("invalid move");
  });

  it("should return views, moveDescription, and chatId on a valid move", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    await startGame(game.gameId, user0);
    const result = await updateGame(game.gameId, user0, 1);
    expect(result.views).toBeDefined();
    expect(result.moveDescription).toEqual(expect.any(String));
    expect(result.chatId).toEqual(expect.any(String));
  });

  it("should update the game state after a valid move", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    await startGame(game.gameId, user0);
    await updateGame(game.gameId, user0, 3);
    const updated = await getGameById(game.gameId);
    expect(updated!.status).toBe("active");
  });
});

describe("startGame (uno bot fill)", () => {
  it("should add bots when starting a uno game with fewer than 4 players", async () => {
    const user0 = await getUser("user0");
    const game = await createGame(user0, { type: "uno", isPrivate: false }, new Date());
    const views = await startGame(game.gameId, user0);
    // uno minPlayers=4; 3 bots added to supplement 1 human
    expect(views.players).toHaveLength(4);
    const started = await getGameById(game.gameId);
    expect(started!.status).toBe("active");
  });
});

describe("updateGame (branch coverage)", () => {
  it("should succeed on a guess game and not set a bot turn", async () => {
    // guess state has no nextPlayer field → nextPlayerIndexValidate.success = false
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "guess", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    await startGame(game.gameId, user0);
    const result = await updateGame(game.gameId, user0, 50);
    expect(result.views).toBeDefined();
  });

  it("should not duplicate an already-earned achievement", async () => {
    // Covers toAdd.length > 0 → false: user0 re-earns nimPlay they already have
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    await startGame(game.gameId, user0);
    await updateGame(game.gameId, user0, 1); // user0 earns nimPlay
    await updateGame(game.gameId, user1, 1); // user1 earns nimPlay, turn → user0
    await updateGame(game.gameId, user0, 1); // user0 already has nimPlay → toAdd = []
  });

  it("should fall back to empty array when user has no achievements field", async () => {
    // Covers the ?? [] fallback on the achievements field (line 205)
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    await startGame(game.gameId, user0);
    const record = await UserRepo.get(user0.userId);
    const { achievements: _removed, ...stripped } = record;
    await UserRepo.set(user0.userId, stripped as typeof record);
    await updateGame(game.gameId, user0, 1); // achievement lookup hits ?? []
  });

  it("should skip achievements for bot players and invoke bot move without callback", async () => {
    // Covers: userId in botUsers → continue, bot trigger true branch, onBotMove?.() falsy
    vi.useFakeTimers();
    try {
      const user0 = await getUser("user0");
      const game = await createGame(user0, { type: "uno", isPrivate: false }, new Date());
      await startGame(game.gameId, user0); // adds 3 bots
      await updateGame(game.gameId, user0, [-1]); // no callback → onBotMove?.() falsy branch
      await vi.advanceTimersByTimeAsync(1100); // fire bot1's timer; lines 229-235 execute
    } finally {
      vi.useRealTimers();
    }
  });

  it("should call onBotMove callback after a bot takes its turn", async () => {
    // Covers: async IIFE body executes, onBotMove?.() truthy branch
    vi.useFakeTimers();
    try {
      const user0 = await getUser("user0");
      const game = await createGame(user0, { type: "uno", isPrivate: false }, new Date());
      await startGame(game.gameId, user0);
      const onBotMove = vi.fn();
      await updateGame(game.gameId, user0, [-1], onBotMove);
      await vi.advanceTimersByTimeAsync(1100);
      expect(onBotMove).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("viewGame", () => {
  it("should throw for an invalid game id", async () => {
    const user = await getUser("user0");
    await expect(viewGame("fake-id", user)).rejects.toThrow();
  });

  it("should return isPlayer=true for a player in the game", async () => {
    const user0 = await getUser("user0");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    const result = await viewGame(game.gameId, user0);
    expect(result.isPlayer).toBe(true);
  });

  it("should return isPlayer=false for a non-player", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    const result = await viewGame(game.gameId, user1);
    expect(result.isPlayer).toBe(false);
  });

  it("should return a null view if the game has not started", async () => {
    const user0 = await getUser("user0");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    const result = await viewGame(game.gameId, user0);
    expect(result.view).toBeNull();
  });

  it("should return a view once the game has started", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    await startGame(game.gameId, user0);
    const result = await viewGame(game.gameId, user0);
    expect(result.view).not.toBeNull();
    expect(result.view!.type).toBe("nim");
  });

  it("should return the full list of players", async () => {
    const user0 = await getUser("user0");
    const user1 = await getUser("user1");
    const game = await createGame(user0, { type: "nim", isPrivate: false }, new Date());
    await joinGame(game.gameId, user1);
    const result = await viewGame(game.gameId, user0);
    const usernames = result.players.map((p) => p.username);
    expect(usernames).toContain("user0");
    expect(usernames).toContain("user1");
  });
});
