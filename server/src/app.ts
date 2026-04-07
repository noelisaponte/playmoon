/* eslint no-console: "off" */

import express, { Router } from "express";
import { Server } from "socket.io";
import { z } from "zod";
import * as http from "node:http";
import * as chat from "./controllers/chat.controller.ts";
import * as game from "./controllers/game.controller.ts";
import * as user from "./controllers/user.controller.ts";
import * as thread from "./controllers/thread.controller.ts";
import { type GameServer } from "./types.ts";
import { authenticateJWT } from "./middleware.ts";
import * as dm from "./controllers/dm.controller.ts";

export const app = express();
export const httpServer = http.createServer(app);
const io: GameServer = new Server(httpServer);

app.use(express.json());

app.use(
  "/api",
  Router()
    .use(
      "/game",
      express
        .Router()
        .use(authenticateJWT)
        .post("/create", game.postCreate)
        .get("/list", game.getList)
        .post("/:id/invite", game.postInvite)
        .get("/:id", game.getById),
    )
    .use(
      "/thread",
      express
        .Router()
        .use(authenticateJWT)
        .post("/create", thread.postCreate)
        .get("/list", thread.getList)
        .get("/:id", thread.getById)
        .post("/:id/comment", thread.postByIdComment),
    )
    .use(
      "/user",
      Router()
        .post("/login", user.postLogin)
        .post("/signup", user.postSignup)
        .get("/:username/friends", user.getUserFriends)
        .use(authenticateJWT) // login and signup don't require auth, but everything else does
        .post("/addtotp", user.postFirstTimeTotp)
        .post("/verifytotp", user.postFirstTimeTotpWithVerifiedSecret)
        .post("/verifytotp-login", user.postTotpLogin)
        .get("/:username/following", user.getUserSocial)
        .use(authenticateJWT)
        .post("/:username/follow", user.postFollowByUsername)
        .post("/:username/unfollow", user.postUnFollowByUsername)
        .post("/:username/following", user.postUserSocial)
        .post("/:username/followers/:followerUsername/block", user.postBlockFollower)
        .post("/:username/followers/:followerUsername/unblock", user.postUnblockFollower)
        .post("/:username/followers/:followerUsername/remove", user.postRemoveFollower)
        .post("/logout", user.postLogout)
        .post("/list", user.postList)
        .post("/delete-account", user.postDeleteAccount)
        .post("/:username", user.postByUsername)
        .get("/:username", user.getByUsername),
    ),
);

io.on("connection", (socket) => {
  const socketId = socket.id;
  console.log(`CONN [${socketId}] connected`);

  socket.on("disconnect", () => {
    console.log(`CONN [${socketId}] disconnected`);
  });

  socket.on("chatJoin", chat.socketJoin(socket, io));
  socket.on("chatLeave", chat.socketLeave(socket, io));
  socket.on("chatSendMessage", chat.socketSendMessage(socket, io));

  socket.on("gameJoinAsPlayer", game.socketJoinAsPlayer(socket, io));
  socket.on("gameMakeMove", game.socketMakeMove(socket, io));
  socket.on("gameStart", game.socketStart(socket, io));
  socket.on("gameWatch", game.socketWatch(socket, io));

  socket.on("dmCreate", dm.socketCreate(socket, io));
  socket.on("dmOpen", dm.socketOpen(socket, io));
  socket.on("dmClose", dm.socketClose(socket, io));
  socket.on("dmSendMessage", dm.socketSendMessage(socket, io));
  socket.on("dmList", dm.socketList(socket, io));
  socket.on("dmAddParticipant", dm.socketAddParticipant(socket, io));
  socket.on("dmLeaveDM", dm.socketLeaveDM(socket, io));
  socket.on("dmAcceptDM", dm.socketAcceptDM(socket, io));
  socket.on("dmDeclineDM", dm.socketDeclineDM(socket, io));

  socket.onAny((name, payload) => {
    const zPayload = z.object({ auth: z.object({ username: z.string() }), payload: z.any() });
    const checked = zPayload.safeParse(payload);

    if (checked.error) {
      console.log(`RECV error: ${checked.error.message}`);
    } else {
      console.log(
        `RECV [${socketId}] got ${name}${checked.data.auth.username} ${JSON.stringify(checked.data.payload)}`,
      );
    }
  });
  socket.onAnyOutgoing((name) => {
    console.log(`SEND [${socketId}] gets ${name}`);
  });
});
