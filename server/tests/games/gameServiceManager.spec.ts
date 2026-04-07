import { describe, it, expect, vi } from "vitest";
import { GameService } from "../../src/games/gameServiceManager.ts";
import type { GameLogic } from "../../src/games/gameLogic.ts";
import type { TaggedGameView } from "@gamenite/shared";

type State = { value: number };
type View = { seen: number };

function makeLogic(overrides: Partial<GameLogic<State, View>> = {}): GameLogic<State, View> {
  return {
    minPlayers: 2,
    maxPlayers: 4,
    start: vi.fn((numPlayers: number) => ({ value: numPlayers })),
    update: vi.fn((_state: State, _move: unknown, _idx: number) => ({ value: 99 })),
    isDone: vi.fn(() => false),
    viewAs: vi.fn((state: State, _idx: number) => ({ seen: state.value })),
    tagView: vi.fn((view: View) => ({ type: "nim", ...view }) as unknown as TaggedGameView),
    describeMove: vi.fn(() => "took 1"),
    ...overrides,
  };
}

describe("GameService constructor", () => {
  it("should store botLogic when provided", () => {
    const botLogic = vi.fn(() => 1);
    const svc = new GameService(makeLogic(), botLogic);
    // botMove works → _botLogic was stored
    expect(() => svc.botMove({ value: 1 }, 0)).not.toThrow();
  });

  it("should leave _botLogic undefined when not provided", () => {
    const svc = new GameService(makeLogic());
    // botMove throws → _botLogic was not stored
    expect(() => svc.botMove({ value: 1 }, 0)).toThrow("This game does not support bots");
  });
});

describe("GameService.minPlayers / maxPlayers", () => {
  it("should delegate to the logic object", () => {
    const svc = new GameService(makeLogic());
    expect(svc.minPlayers).toBe(2);
    expect(svc.maxPlayers).toBe(4);
  });
});

describe("GameService.create", () => {
  it("should return state and views for all players", () => {
    const logic = makeLogic();
    const svc = new GameService(logic);
    const result = svc.create(["u1", "u2"]);
    expect(result.state).toEqual({ value: 2 });
    expect(result.views.players).toHaveLength(2);
    expect(result.views.players[0].userId).toBe("u1");
    expect(result.views.watchers).toBeDefined();
  });
});

describe("GameService.update", () => {
  it("should return null when logic.update returns null (invalid move)", () => {
    const logic = makeLogic({ update: vi.fn(() => null) });
    const svc = new GameService(logic);
    const result = svc.update({ value: 0 }, "bad-move", 0, ["u1", "u2"]);
    expect(result).toBeNull();
  });

  it("should return updated state, views, done, and moveDescription on a valid move", () => {
    const logic = makeLogic();
    const svc = new GameService(logic);
    const result = svc.update({ value: 0 }, "move", 0, ["u1", "u2"]);
    expect(result).not.toBeNull();
    expect(result!.state).toEqual({ value: 99 });
    expect(result!.done).toBe(false);
    expect(result!.moveDescription).toBe("took 1");
    expect(result!.views.players).toHaveLength(2);
  });
});

describe("GameService.view", () => {
  it("should throw when state is null/undefined", () => {
    const svc = new GameService(makeLogic());
    expect(() => svc.view(null, 0)).toThrow("Game state does not exist");
    expect(() => svc.view(undefined, 0)).toThrow("Game state does not exist");
  });

  it("should return the tagged view for a valid state", () => {
    const svc = new GameService(makeLogic());
    const result = svc.view({ value: 5 }, 0);
    expect(result).toBeDefined();
  });
});

describe("GameService.botMove", () => {
  it("should throw when no botLogic was provided", () => {
    const svc = new GameService(makeLogic());
    expect(() => svc.botMove({ value: 1 }, 0)).toThrow("This game does not support bots");
  });

  it("should return the bot logic result when botLogic is provided", () => {
    const botLogic = vi.fn((_state: State, _idx: number) => 42);
    const svc = new GameService(makeLogic(), botLogic);
    const move = svc.botMove({ value: 3 }, 1);
    expect(move).toBe(42);
    expect(botLogic).toHaveBeenCalledWith({ value: 3 }, 1);
  });
});
