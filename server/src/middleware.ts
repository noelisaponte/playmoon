import { jwtVerify } from "jose";
import type { NextFunction, Request, Response } from "express";
import { zUserAuth } from "@gamenite/shared";
import dotenv from "dotenv";
import { getUserByUsername } from "./services/auth.service.ts";
import { type UserWithId } from "./types.ts";
dotenv.config();

export const authenticateJWT = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1]; // Assuming "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const jwtSecret = new TextEncoder().encode(process.env.JWT_SERVER_SECRET);
    const { payload } = await jwtVerify<UserWithId>(token, jwtSecret);
    const userAuth = zUserAuth.safeParse(req.body);
    if (!userAuth.success) {
      return res.status(400).json({ error: "Poorly-formed request" });
    }

    const user = await getUserByUsername(userAuth.data.username);
    if (!user) {
      return res.status(403).json({ error: "Invalid token" });
    }

    // check if the user in the token matches the user making the request
    if (user !== payload) {
      return res.status(403).json({ error: "Invalid token" });
    }
    // user objects are part of the payload, so we don't need to attach them
    return next(); // Proceed to the next middleware or route handler
  } catch (err) {
    return res.status(403).json({ error: "Invalid token" });
  }
};
