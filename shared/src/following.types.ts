import { z } from "zod";

/**
 * Represents a follower as exposed to the client
 * - `username`: username of the follower
 * - `followedOn`: when the follower followed the user
 */
export interface FollowerInfo {
  username: string;
  followedOn: Date;
}

/**
 * Represents a follow request as exposed to the client
 * - `username`: username of the follower
 */
export interface FollowRequestInfo {
  username: string;
}


/*** TYPES USED IN THE FOLLOWER API ***/

/**
 * Relevant information for informing the client they have a follow request
 */
export interface FollowRequestPayload {
  username: string;
  followedOn: Date;
}

export const zNewFollowRequest = z.object({
  username: z.string(),
  followedOn: z.date(),
});

export type NewFollowRequest = z.infer<typeof zNewFollowRequest>;


