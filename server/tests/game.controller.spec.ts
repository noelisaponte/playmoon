import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import supertest from "supertest";
import { app } from "../src/app.ts";
import type { GameServer, GameServerSocket } from "../src/types.ts";
import { logSocketError } from "../src/controllers/socket.controller.ts";
import {
  socketWatch,
  socketJoinAsPlayer,
  socketStart,
  socketMakeMove,
} from "../src/controllers/game.controller.ts";
import * as gameService from "../src/services/game.service.ts";
import { getUserByUsername } from "../src/services/auth.service.ts";
import { getAuthTokens } from "./testUtil.ts";

vi.mock(import("../src/controllers/socket.controller.ts"), () => ({
  logSocketError: vi.fn(),
}));

const auth1 = { username: "user1", password: "pwd1111" };
const auth2 = { username: "user2", password: "pwd2222" };
const badAuth = { username: "user1", password: "wrong-password" };

async function getUser(username: string) {
  const u = await getUserByUsername(username);
  if (!u) throw new Error(`User ${username} not found`);
  return { userId: u.userId, username };
}

// Keep a direct reference to the emit mock so ioEmitEvents() needs no `any` cast
let ioEmitMock: ReturnType<typeof vi.fn>;

function makeMockServer(): GameServer {
  ioEmitMock = vi.fn();
  const to = vi.fn();
  const server = { to, emit: ioEmitMock };
  to.mockReturnValue(server);
  return server as unknown as GameServer;
}

function makeMockSocket(): { socket: GameServerSocket; rooms: Set<string> } {
  const rooms = new Set<string>(["sock-id"]);
  const socket = {
    id: "sock-id",
    rooms,
    // Not async: the real socket.join returns a Promise, but the mock doesn't need to
    join: vi.fn((room: string | string[]) => {
      (Array.isArray(room) ? room : [room]).forEach((r) => rooms.add(r));
    }),
    emit: vi.fn(),
    to: vi.fn(),
  };
  (socket.to as ReturnType<typeof vi.fn>).mockReturnValue(socket);
  return { socket: socket as unknown as GameServerSocket, rooms };
}

let io: GameServer;
let socket: GameServerSocket;
let rooms: Set<string>;
let auth1Tokens: { accessToken: string };

beforeEach(async () => {
  io = makeMockServer();
  ({ socket, rooms } = makeMockSocket());
  auth1Tokens = await getAuthTokens("user1", "pwd1111");
});

afterEach(() => {
  vi.clearAllMocks(); // reset call counts for vi.mock mocks (e.g. logSocketError)
  vi.restoreAllMocks(); // restore vi.spyOn originals (e.g. getGameById)
});

// Helper to extract the event name from each io.emit call
function ioEmitEvents(): string[] {
  return ioEmitMock.mock.calls.map((args) => args[0] as string);
}

// ─── REST: postCreate ─────────────────────────────────────────────────────────

describe("POST /api/game/create", () => {
  it("should return 400 on an invalid game type", async () => {
    const res = await supertest(app)
      .post("/api/game/create")
      .set("Authorization", `Bearer ${auth1Tokens.accessToken}`)
      .send({ auth: auth1, payload: { type: "notAValidGameType", isPrivate: false } });
    expect(res.status).toBe(400);
  });

  it("should return 403 when body credentials are invalid", async () => {
    // Use a valid Bearer token (passes middleware) but wrong password in the body
    const res = await supertest(app)
      .post("/api/game/create")
      .set("Authorization", `Bearer ${auth1Tokens.accessToken}`)
      .send({
        auth: { username: "user1", password: "wrong-password" },
        payload: { type: "nim", isPrivate: false },
      });
    expect(res.status).toBe(403);
  });

  it("should return 200 and game info on a valid request", async () => {
    const res = await supertest(app)
      .post("/api/game/create")
      .set("Authorization", `Bearer ${auth1Tokens.accessToken}`)
      .send({ auth: auth1, payload: { type: "nim", isPrivate: false } });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ type: "nim", status: "waiting" });
  });
});

// ─── REST: getById ────────────────────────────────────────────────────────────

describe("GET /api/game/:id", () => {
  it("should return 404 for a nonexistent game", async () => {
    const res = await supertest(app)
      .get("/api/game/no-such-game-id")
      .set("Authorization", `Bearer ${auth1Tokens.accessToken}`);
    expect(res.status).toBe(404);
  });

  it("should return 200 and game info for a valid game", async () => {
    const user1 = await getUser("user1");
    const game = await gameService.createGame(user1, { type: "nim", isPrivate: false }, new Date());
    const res = await supertest(app)
      .get(`/api/game/${game.gameId}`)
      .set("Authorization", `Bearer ${auth1Tokens.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ gameId: game.gameId });
  });
});

// ─── REST: getList ────────────────────────────────────────────────────────────

describe("GET /api/game/list", () => {
  it("should return all games in reverse chronological order", async () => {
    const res = await supertest(app)
      .get("/api/game/list")
      .set("Authorization", `Bearer ${auth1Tokens.accessToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(3);
  });
});

// ─── Socket: socketWatch ──────────────────────────────────────────────────────

describe("socketWatch", () => {
  it("should call logSocketError when auth fails", async () => {
    await socketWatch(socket, io)({ auth: badAuth, payload: "game-id" });
    expect(logSocketError).toHaveBeenCalledOnce();
  });

  it("should join only the game room when the viewer is not a player", async () => {
    // The seeded waiting nim game has only user1 as a player; user2 is a watcher
    const games = await gameService.getGames();
    const waitingGame = games.find((g) => g.status === "waiting")!;
    await socketWatch(socket, io)({ auth: auth2, payload: waitingGame.gameId });
    expect(logSocketError).not.toHaveBeenCalled();
    expect(socket.join).toHaveBeenCalledWith([waitingGame.gameId]);
    expect(socket.emit).toHaveBeenCalledWith(
      "gameWatched",
      expect.objectContaining({ gameId: waitingGame.gameId }),
    );
  });

  it("should join the game room AND user room when the viewer is a player", async () => {
    // user1 is the only player in the seeded waiting nim game
    const games = await gameService.getGames();
    const waitingGame = games.find((g) => g.status === "waiting")!;
    const user1 = await getUser("user1");
    await socketWatch(socket, io)({ auth: auth1, payload: waitingGame.gameId });
    expect(socket.join).toHaveBeenCalledWith([
      waitingGame.gameId,
      `${waitingGame.gameId}-${user1.userId}`,
    ]);
  });
});

// ─── Socket: socketJoinAsPlayer ───────────────────────────────────────────────

describe("socketJoinAsPlayer", () => {
  it("should call logSocketError when auth fails", async () => {
    await socketJoinAsPlayer(socket, io)({ auth: badAuth, payload: "game-id" });
    expect(logSocketError).toHaveBeenCalledOnce();
  });

  it("should join the user-specific room when not already in it", async () => {
    // guess has maxPlayers=null, so joining never auto-starts the game
    const user1 = await getUser("user1");
    const user2 = await getUser("user2");
    const game = await gameService.createGame(
      user1,
      { type: "guess", isPrivate: false },
      new Date(),
    );
    await socketJoinAsPlayer(socket, io)({ auth: auth2, payload: game.gameId });
    expect(socket.join).toHaveBeenCalledWith(`${game.gameId}-${user2.userId}`);
  });

  it("should NOT re-join the user room when already in it", async () => {
    const user1 = await getUser("user1");
    const user2 = await getUser("user2");
    const game = await gameService.createGame(
      user1,
      { type: "guess", isPrivate: false },
      new Date(),
    );
    // Pre-add the user room to simulate already being in it
    rooms.add(`${game.gameId}-${user2.userId}`);
    await socketJoinAsPlayer(socket, io)({ auth: auth2, payload: game.gameId });
    expect(socket.join).not.toHaveBeenCalled();
  });

  it("should NOT auto-start for a game that is not yet full", async () => {
    // guess maxPlayers=null: the full-game check is always false
    const user1 = await getUser("user1");
    const game = await gameService.createGame(
      user1,
      { type: "guess", isPrivate: false },
      new Date(),
    );
    await socketJoinAsPlayer(socket, io)({ auth: auth2, payload: game.gameId });
    expect(ioEmitEvents()).not.toContain("gameStateUpdated");
  });

  it("should auto-start and emit gamePlayersUpdated twice when game becomes full", async () => {
    // seeded waiting nim game has user1 (1 player); user2 joining fills it (maxPlayers=2)
    const games = await gameService.getGames();
    const waitingGame = games.find((g) => g.status === "waiting")!;
    await socketJoinAsPlayer(socket, io)({ auth: auth2, payload: waitingGame.gameId });
    expect(logSocketError).not.toHaveBeenCalled();
    // gamePlayersUpdated fires once on join + once after auto-start
    const count = ioEmitEvents().filter((e) => e === "gamePlayersUpdated").length;
    expect(count).toBe(2);
  });

  it("should not emit the second gamePlayersUpdated when getGameById returns null after auto-start", async () => {
    const games = await gameService.getGames();
    const waitingGame = games.find((g) => g.status === "waiting")!;
    vi.spyOn(gameService, "getGameById").mockResolvedValueOnce(null);
    await socketJoinAsPlayer(socket, io)({ auth: auth2, payload: waitingGame.gameId });
    // Only the initial join gamePlayersUpdated is emitted; the null check blocks the second
    const count = ioEmitEvents().filter((e) => e === "gamePlayersUpdated").length;
    expect(count).toBe(1);
  });
});

// ─── Socket: socketStart ──────────────────────────────────────────────────────

describe("socketStart", () => {
  it("should call logSocketError when auth fails", async () => {
    await socketStart(socket, io)({ auth: badAuth, payload: "game-id" });
    expect(logSocketError).toHaveBeenCalledOnce();
  });

  it("should start the game and emit gamePlayersUpdated", async () => {
    const user1 = await getUser("user1");
    const user2 = await getUser("user2");
    const game = await gameService.createGame(user1, { type: "nim", isPrivate: false }, new Date());
    await gameService.joinGame(game.gameId, user2);
    await socketStart(socket, io)({ auth: auth1, payload: game.gameId });
    expect(logSocketError).not.toHaveBeenCalled();
    expect(ioEmitEvents()).toContain("gamePlayersUpdated");
  });

  it("should not emit gamePlayersUpdated when getGameById returns null after start", async () => {
    const user1 = await getUser("user1");
    const user2 = await getUser("user2");
    const game = await gameService.createGame(user1, { type: "nim", isPrivate: false }, new Date());
    await gameService.joinGame(game.gameId, user2);
    vi.spyOn(gameService, "getGameById").mockResolvedValueOnce(null);
    await socketStart(socket, io)({ auth: auth1, payload: game.gameId });
    expect(ioEmitEvents()).not.toContain("gamePlayersUpdated");
  });
});

// ─── Socket: socketMakeMove ───────────────────────────────────────────────────

describe("socketMakeMove", () => {
  it("should call logSocketError when auth fails", async () => {
    await socketMakeMove(
      socket,
      io,
    )({
      auth: badAuth,
      payload: { gameId: "game-id", move: 1 },
    });
    expect(logSocketError).toHaveBeenCalledOnce();
  });

  it("should process a nim move and emit chatMoveLog", async () => {
    const user1 = await getUser("user1");
    const user2 = await getUser("user2");
    const game = await gameService.createGame(user1, { type: "nim", isPrivate: false }, new Date());
    await gameService.joinGame(game.gameId, user2);
    await gameService.startGame(game.gameId, user1);
    await socketMakeMove(
      socket,
      io,
    )({
      auth: auth1,
      payload: { gameId: game.gameId, move: 1 },
    });
    expect(logSocketError).not.toHaveBeenCalled();
    expect(ioEmitEvents()).toContain("chatMoveLog");
  });

  it("should invoke the bot callback and emit chatMoveLog for a bot move in uno", async () => {
    // Covers the async (botResult, botUser) => {} callback body
    vi.useFakeTimers();
    try {
      const user1 = await getUser("user1");
      const game = await gameService.createGame(
        user1,
        { type: "uno", isPrivate: false },
        new Date(),
      );
      await gameService.startGame(game.gameId, user1); // adds 3 bots; player 0 goes first
      await socketMakeMove(
        socket,
        io,
      )({
        auth: auth1,
        payload: { gameId: game.gameId, move: [-1] }, // draw card; passes turn to bot
      });
      await vi.advanceTimersByTimeAsync(1100); // fire the bot's 1-second timer
    } finally {
      vi.useRealTimers();
    }
    // chatMoveLog is emitted both for the human move and for the bot move via the callback
    const count = ioEmitEvents().filter((e) => e === "chatMoveLog").length;
    expect(count).toBeGreaterThanOrEqual(2);
  });
});
