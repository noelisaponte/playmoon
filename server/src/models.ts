import type { GameKey } from "@gamenite/shared";
import type { AchievementInfo } from "@gamenite/shared/src/achievement.types.ts";

/**
 * Record identifiers used to look up keys in a database. This type
 * abbreviation is intended to suggest that the key should be a randomly
 * generated unique ID.
 */
export type RecordId = string;

/**
 * Actual JavaScript Date objects can't necessarily be stored in a database;
 * this type indicates that the string should be the result of taking a Date
 * object and turning it to a string with the Date.toISOString() method.
 */
export type DateISO = string;

/**
 * Represents a user's authorization record in the database.
 * - `user`: the user ID of the corresponding User model
 * - `password`: the password for this user
 */
export interface AuthRecord {
  userId: RecordId; // References User models
  password: string;
  totpSecret?: string;
  salt: string; // Salt used for hashing the password
}

/**
 * Represents a chat document in the database.
 * - `messages`: the ordered list of messages in the chat
 * - `moveLog`: the ordered list of move log entries for this chat
 * - `createdAt`: when the chat was created
 */
export interface ChatRecord {
  messages: RecordId[]; // References Message models
  moveLog: MoveLogEntry[];
  createdAt: DateISO;
}

/**
 * Represents a game move log entry stored in a chat.
 * - `moveDescription`: human-readable description of the move
 * - `userId`: the user who made the move
 * - `createdAt`: when the move was made
 */
export interface MoveLogEntry {
  moveDescription: string;
  userId: RecordId;
  createdAt: DateISO;
}

/**
 * Represents a comment in the database.
 * - `text`: comment contents
 * - `createdBy`: username of the commenter
 * - `createdAt`: when the comment was made
 * - `editedAt`: when the comment was last modified
 */
export interface CommentRecord {
  text: string;
  createdBy: RecordId; // References User records
  createdAt: DateISO;
  editedAt?: DateISO;
}

/**
 * Represents a game document in the database.
 * - `type`: picks which game this is
 * - `state`: absent if the game hasn't started, or the id for the game's state
 * - `chat`: id for the game's chat
 * - `players`: active players for the game
 * - `createdAt`: when the game was created
 * - `createdBy`: username of the person who created the game
 */
export interface GameRecord {
  type: GameKey;
  state?: unknown;
  done: boolean;
  chat: RecordId; // References Chat records
  players: RecordId[]; // References User records
  invitedUsers?: RecordId[];
  isPrivate?: boolean;
  createdAt: DateISO;
  createdBy: RecordId; // References User records
}

/**
 * Represents a message in the database.
 * - `text`: message contents
 * - `createdBy`: username of message sender
 * - `createdAt`: when the message was sent
 */
export interface MessageRecord {
  text: string;
  createdBy: RecordId; // References User records
  createdAt: DateISO;
}

/**
 * Represents a forum post as it's stored in the database.
 * - `title`: post title
 * - `text`: post contents
 * - `createdAt`: when the thread was posted
 * - `createdBy`: username of OP
 * - `comments`: replies to the post
 */
export interface ThreadRecord {
  title: string;
  text: string;
  createdAt: DateISO;
  createdBy: RecordId; // References User records
  comments: RecordId[]; // References Comment records
}

/**
 * Represents a user document in the database.
 * - `password`: user's password
 * - `display`: A display name
 * - `createdAt`: when this user registered.
 * - 'achievements' : user acheivements
 * - 'showAchievements' : user wants to show achievements (or not)
 */
export interface UserRecord {
  username: string; // References Auth records
  display: string;
  createdAt: DateISO;
  achievements: AchievementInfo[];
  showAchievements: boolean;
  accessToken?: string;
  refreshToken?: string;
  loginRequestTimestamps: DateISO[];
  lastActivityAt?: DateISO;
}
/**
 * Represents the database record of DMs
 *  - `participants`:the participants of the DM conversation
 *  - `messages`: the messages of the conversation
 *  - `createdAt`: when the conversation was created
 *  - `lastMessageAt`: when the last message was sent
 */
export interface DMConversationRecord {
  participants: DMParticipant[];
  messages: RecordId[];
  createdAt: DateISO;
  lastMessageAt: DateISO;
}
/**
 * Represents the participant for a DM
 *  - 'userId' the user who is the participant
 *  - 'status' a flag that says whether or not a user has
 * accepted a dm request or not
 */
export interface DMParticipant {
  userId: RecordId;
  status: "pending" | "accepted";
}

/**
 * Represents a user's following history
 * -`followers`:users who follow this user
 * -`following`:users this user follows
 * -`blocked`:users blocked by this user
 */
export interface FollowingRecord {
  followers: RecordId[];
  following: RecordId[];
  blocked: RecordId[];
}
