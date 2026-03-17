import { jwtVerify } from "jose";
import type { NextFunction, Request, Response } from "express";
import dotenv from "dotenv";
import { getTokensByUserId } from "./services/auth.service.ts";
import { type UserWithId } from "./types.ts";
dotenv.config();

export const authenticateJWT = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1]; // Assuming "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const jwtSecret = new TextEncoder().encode(
      process.env.JWT_SERVER_SECRET ?? "defaultSecretDontUseInProduction",
    );
    const { payload } = await jwtVerify<{ user: UserWithId }>(token, jwtSecret);

    const tokens = await getTokensByUserId(payload.user.userId);
    if (!tokens) {
      return res.status(403).json({ error: "Invalid token" });
    }

    // check if the user in the token matches the user making the request
    if (tokens.accessToken !== token) {
      return res.status(403).json({ error: "Invalid token" });
    }
    // user objects are part of the payload, so we don't need to attach them
    return next(); // Proceed to the next middleware or route handler
  } catch (err) {
    return res.status(403).json({ error: "Invalid token" });
  }
};
