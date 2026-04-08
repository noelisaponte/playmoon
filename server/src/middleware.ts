import { jwtVerify } from "jose";
import type { NextFunction, Request, Response } from "express";
import dotenv from "dotenv";
import { getTokensByUserId, touchActivity } from "./services/auth.service.ts";
import { type UserWithId } from "./types.ts";
dotenv.config();

export const authenticateJWT = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token =
    (authHeader && authHeader.split(" ")[1]) ?? (req.cookies?.accessToken as string | undefined);

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const jwtSecret = new TextEncoder().encode(process.env.JWT_SERVER_SECRET);
    const { payload } = await jwtVerify<{ user: UserWithId }>(token, jwtSecret);

    const tokens = await getTokensByUserId(payload.user.userId);
    if (!tokens) {
      return res.status(403).json({ error: "Invalid token" });
    }

    // check if the user in the token matches the user making the request
    if (tokens.accessToken !== token) {
      return res.status(403).json({ error: "Invalid token" });
    }

    // enforce 2-hour inactivity logout (touchActivity returns false if expired)
    const active = await touchActivity(payload.user.userId);
    if (!active) {
      return res.status(403).json({ error: "Session expired due to inactivity" });
    }

    return next(); // Proceed to the next middleware or route handler
  } catch (err) {
    return res.status(403).json({ error: "Invalid token" });
  }
};
