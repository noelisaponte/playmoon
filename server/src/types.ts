import { type Server, type Socket } from "socket.io";
import { type Request, type Response } from "express";
import { z } from "zod";
import {
  type ClientToServerEvents,
  type ServerToClientEvents,
  type TaggedGameView,
} from "@gamenite/shared";

export type SocketAPI = (
  socket: GameServerSocket,
  io: GameServer,
) => (payload: unknown) => Promise<void>;

export type RestAPI<R = unknown, P = { [key: string]: string }> = (
  req: Request<P, R | { error: string }, unknown>,
  res: Response<R | { error: string }>,
) => Promise<void>;

export type GameServer = Server<ClientToServerEvents, ServerToClientEvents>;
export type GameServerSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export interface GameViewUpdates {
  watchers: TaggedGameView;
  players: { userId: string; view: TaggedGameView }[];
}

export type UserWithId = z.infer<typeof zUserWithId>;

export const zUserWithId = z.object({
  userId: z.string(),
  username: z.string(),
});
