import {
  type GameInfo,
  type GameKey,
  type TaggedGameView,
  type GameCreatePayload,
} from "@gamenite/shared";
import { createChat } from "./chat.service.ts";
import { botUsers, populateSafeUserInfo } from "./user.service.ts";
import { type GameServicer } from "../games/gameServiceManager.ts";
import { nimGameService } from "../games/nim.ts";
import { guessGameService } from "../games/guess.ts";
import { unoGameService } from "../games/uno.ts";
import { type GameViewUpdates, type UserWithId } from "../types.ts";
import { GameRepo, UserRepo } from "../repository.ts";
import { type AchievementInfo } from "@gamenite/shared/src/achievement.types.ts";
import { gameAchievementHandlers } from "../games/achievementManager.ts";
import type { GameRecord } from "../models.ts";

import { z } from "zod";

/**
 * The service interface for individual games
 */
export const gameServices: { [key in GameKey]: GameServicer } = {
  nim: nimGameService,
  guess: guessGameService,
  uno: unoGameService,
};

/**
 * Expand a stored game
 *
 * @param gameId - Valid game id
 * @returns the expanded game info object
 */
async function populateGameInfo(gameId: string): Promise<GameInfo> {
  const game = await GameRepo.get(gameId);
  return {
    gameId,
    createdBy: await populateSafeUserInfo(game.createdBy),
    chat: game.chat,
    createdAt: new Date(game.createdAt),
    players: await Promise.all(game.players.map(populateSafeUserInfo)),
    type: game.type,
    status: !game.state ? "waiting" : game.done ? "done" : "active",
    minPlayers: gameServices[game.type].minPlayers,
    isPrivate: game.isPrivate ?? false,
  };
}

/**
 * Checks if a user was invited to or is the host of a private game
 *
 * @param game - the record of the game in question
 * @param user - the user we are checking
 * @returns true if the user was invited or is the host or false if not
 */
function canUserAccessGame(game: GameRecord, user: UserWithId): boolean {
  if (!(game.isPrivate ?? false)) return true;
  if (game.createdBy === user.userId) return true;
  if (game.players.some((userId) => userId === user.userId)) return true;
  return (game.invitedUsers ?? []).some((userId) => userId === user.userId);
}

/**
 * Create and store a new game
 *
 * @param user - Initial player in the game's waiting room
 * @param type - Game payload
 * @param createdAt - Creation time for this game
 * @returns the new game's info object
 */
export async function createGame(
  user: UserWithId,
  payload: GameCreatePayload,
  createdAt: Date,
): Promise<GameInfo> {
  const chat = await createChat(createdAt);
  const gameId = await GameRepo.add({
    type: payload.type,
    done: false,
    chat: chat.chatId,
    createdAt: createdAt.toISOString(),
    createdBy: user.userId,
    players: [user.userId],
    invitedUsers: [],
    isPrivate: payload.isPrivate,
  });
  return populateGameInfo(gameId);
}

/**
 * Retrieves a single game from the database. If you expect the id to be valid, use `forceGameById`.
 *
 * @param gameId - Ostensible game id
 * @returns the game's info object, or null
 */
export async function getGameById(gameId: string, viewer?: UserWithId): Promise<GameInfo | null> {
  const game = await GameRepo.find(gameId);
  if (!game) return null;
  if (viewer && !canUserAccessGame(game, viewer)) return null;
  return populateGameInfo(gameId);
}

/**
 * Adds a user to a game that hasn't started yet. If the resulting game object has the maximum
 * allowed number of players, it is the responsibility of the caller to start the game.
 *
 * @param gameId - Ostensible game id
 * @param user - Authenticated user
 * @returns the game's info object, with the `user` listed among the players
 * @throws if the user was not invited, if the game id is not valid, if the game has started, or if the game cannot accept more
 * players
 */
export async function joinGame(gameId: string, user: UserWithId): Promise<GameInfo> {
  const game = await GameRepo.find(gameId);
  if (!game) throw new Error(`user ${user.username} joining invalid game`);
  if (!canUserAccessGame(game, user)) {
    throw new Error(`user ${user.username} joining private game without invite`);
  }
  if (game.state) {
    throw new Error(`user ${user.username} joining game that started`);
  }
  if (game.players.some((userId) => userId === user.userId)) {
    throw new Error(`user ${user.username} joining game they are in already`);
  }
  if (game.players.length === gameServices[game.type].maxPlayers) {
    throw new Error(`user ${user.username} joining full`);
  }

  game.players = [...game.players, user.userId];
  await GameRepo.set(gameId, game);

  return populateGameInfo(gameId);
}

/**
 * Initializes a game that hasn't started yet
 *
 * @param gameId - Ostensible game id
 * @param user - Authenticated user
 * @returns the necessary views for everyone watching the game
 * @throws if the game id is not valid, if the game already started, or if the game lacks enough
 * players to start
 */
export async function startGame(gameId: string, user: UserWithId): Promise<GameViewUpdates> {
  const game = await GameRepo.find(gameId);
  if (!game) throw new Error(`user ${user.username} starting invalid game`);
  if (game.state) {
    throw new Error(`user ${user.username} starting game that started`);
  }

  const key: GameKey = game.type;
  if (game.players.length < gameServices[key].minPlayers && key === "uno") {
    const neededBots = gameServices[key].minPlayers - game.players.length;
    for (let i = 0; i < neededBots; i++) {
      game.players = [...game.players, Object.values(botUsers)[i].username];
    }
  } else if (game.players.length < gameServices[key].minPlayers) {
    throw new Error(`user ${user.username} starting underpopulated game`);
  }
  if (!game.players.some((userId) => userId === user.userId)) {
    throw new Error(`user ${user.username} starting game they're not in`);
  }
  const { state, views } = gameServices[key].create(game.players);

  game.state = state;
  await GameRepo.set(gameId, game);

  return Promise.resolve(views);
}

/**
 * Get a list of all games
 *
 * @returns a list of game summaries, ordered reverse chronologically
 */
export async function getGames(viewer?: UserWithId): Promise<GameInfo[]> {
  const keys = await GameRepo.getAllKeys();
  const visibleKeys = viewer
    ? (
        await Promise.all(
          keys.map(async (gameId) => {
            const game = await GameRepo.find(gameId);
            return game && canUserAccessGame(game, viewer) ? gameId : null;
          }),
        )
      ).filter((gameId): gameId is string => gameId !== null)
    : keys;
  const unsorted = await Promise.all(visibleKeys.map(populateGameInfo));
  return unsorted.toSorted((game1, game2) => game2.createdAt.getTime() - game1.createdAt.getTime());
}

/**
 * Represents the result of a game update, including view updates and the
 * move description suffix (the display name is prepended by the caller).
 */
export interface GameUpdateResult {
  views: GameViewUpdates;
  moveDescription: string;
  chatId: string;
}

/**
 * Updates a game state and returns the necessary view updates
 *
 * @param gameId - Ostensible game id
 * @param user - Authenticated user
 * @param move - Unsanitized game move
 * @returns the view updates and move description to send to players and watchers
 * @throws if the game id or move is not valid
 */
export async function updateGame(
  gameId: string,
  user: UserWithId,
  move: unknown,
  onBotMove?: (result: GameUpdateResult, botUser: UserWithId) => void,
): Promise<GameUpdateResult> {
  const game = await GameRepo.find(gameId);
  if (!game) throw new Error(`user ${user.username} acted on an invalid game`);
  if (!game.state) {
    throw new Error(`user ${user.username} made a move in game of that hadn't started`);
  }
  const playerIndex = game.players.findIndex((userId) => userId === user.userId);
  if (playerIndex < 0) {
    throw new Error(`user ${user.username} made a move in a game they weren't playing`);
  }

  const result = gameServices[game.type].update(game.state, move, playerIndex, game.players);
  if (!result) throw new Error(`user ${user.username} made an invalid move in ${game.type}`);
  for (let i = 0; i < game.players.length; i++) {
    const userId = game.players[i];
    if (userId in botUsers) continue; // don't award achievements to bots
    const newAchievements = gameAchievementHandlers[game.type].obtainedAchievements(
      game.state,
      move,
      i,
      playerIndex,
    );
    if (newAchievements.length > 0) {
      const userRecord = await UserRepo.get(userId);
      const existing = userRecord.achievements ?? [];
      const existingNames = new Set(existing.map((a: AchievementInfo) => a.achievementName));

      const toAdd = newAchievements.filter((a) => !existingNames.has(a.achievementName));

      if (toAdd.length > 0) {
        userRecord.achievements = [...existing, ...toAdd];
        await UserRepo.set(userId, userRecord);
      }
    }
  }
  game.state = result.state;
  game.done = game.done || result.done;
  await GameRepo.set(gameId, game);

  const nextPlayerIndexValidate = z.object({ nextPlayer: z.number() }).safeParse(game.state);
  if (nextPlayerIndexValidate.success) {
    const nextPlayerIndex = nextPlayerIndexValidate.data.nextPlayer;
    if (!game.done && game.players[nextPlayerIndex] in botUsers) {
      const nextUserId = game.players[nextPlayerIndex];
      const botUser: UserWithId = { userId: nextUserId, username: nextUserId };

      void (async () => {
        await new Promise<void>((resolve) => setTimeout(resolve, 1000));
        const botMoveResult = await updateGame(
          gameId,
          botUser,
          gameServices[game.type].botMove(game.state, nextPlayerIndex),
          onBotMove,
        );
        onBotMove?.(botMoveResult, botUser);
      })();
    }
  }

  return {
    views: result.views,
    moveDescription: result.moveDescription,
    chatId: game.chat,
  };
}

/**
 * View a game as a specific user
 * @param gameId - Ostensible game id
 * @param user - Authenticated user
 * @returns A boolean for whether that user is a player, the player's view, and the list of players
 */
export async function viewGame(gameId: string, user: UserWithId) {
  const game = await GameRepo.find(gameId);
  if (!game) throw new Error(`user ${user.username} viewed an invalid game id`);
  if (!canUserAccessGame(game, user)) {
    throw new Error(`user ${user.username} viewed private game without invite`);
  }
  const playerIndex = game.players.findIndex((userId) => userId === user.userId);
  let view: TaggedGameView | null = null;
  if (game.state) {
    view = gameServices[game.type].view(game.state, playerIndex);
  }
  return {
    isPlayer: playerIndex >= 0,
    view,
    players: await Promise.all(game.players.map(populateSafeUserInfo)),
  };
}

/**
 * Sends an invite to a user to join a game
 */
export async function inviteUserToGame(
  gameId: string,
  inviter: UserWithId,
  invitedUser: UserWithId,
): Promise<void> {
  const game = await GameRepo.find(gameId);
  if (!game) throw new Error(`user ${inviter.username} invited to invalid game`);
  if (!canUserAccessGame(game, inviter)) {
    throw new Error(`user ${inviter.username} invited to private game without access`);
  }
  if (game.createdBy !== inviter.userId) {
    throw new Error(`user ${inviter.username} invited to game they do not own`);
  }
  if (!(game.isPrivate ?? false)) return;
  if (game.players.some((userId) => userId === invitedUser.userId)) return;
  const invitedUsers = new Set(game.invitedUsers ?? []);
  invitedUsers.add(invitedUser.userId);
  game.invitedUsers = [...invitedUsers];
  await GameRepo.set(gameId, game);
}
