import {
  type ChatInfo,
  type ChatMoveLogPayload,
  type ChatNewMessagePayload,
  type ChatUserJoinedPayload,
  type ChatUserLeftPayload,
} from "./chat.types.ts";
import {
  type DMAddParticipantPayload,
  type DMConversationInfo,
  type DMNewMessagePayload,
  type DMSendMessagePayload,
} from "./dm.types.ts";
import { type NewMessagePayload } from "./message.types.ts";
import { type WithAuth } from "./auth.types.ts";
import { type GameMakeMovePayload, type GamePlayInfo, type TaggedGameView } from "./game.types.ts";
import { type SafeUserInfo } from "./user.types.ts";

/**
 * The Socket.io interface for client to server communication
 */
export interface ClientToServerEvents {
  chatJoin: (payload: WithAuth<string>) => void;
  chatLeave: (payload: WithAuth<string>) => void;
  chatSendMessage: (payload: WithAuth<NewMessagePayload>) => void;
  gameJoinAsPlayer: (payload: WithAuth<string>) => void;
  gameMakeMove: (payload: WithAuth<GameMakeMovePayload>) => void;
  gameStart: (payload: WithAuth<string>) => void;
  gameWatch: (payload: WithAuth<string>) => void;
  dmCreate: (payload: WithAuth<undefined>) => void;
  dmOpen: (payload: WithAuth<string>) => void;
  dmClose: (payload: WithAuth<string>) => void;
  dmAddParticipant: (payload: WithAuth<DMAddParticipantPayload>) => void;
  dmSendMessage: (payload: WithAuth<DMSendMessagePayload>) => void;
  dmList: (payload: WithAuth<void>) => void;
  dmLeaveDM: (payload: WithAuth<string>) => void;
  dmAcceptDM: (payload: WithAuth<string>) => void;
  dmDeclineDM: (payload: WithAuth<string>) => void;
}

/**
 * The Socket.io interface for server to client information
 */
export interface ServerToClientEvents {
  chatJoined: (payload: ChatInfo) => void;
  chatMoveLog: (payload: ChatMoveLogPayload) => void;
  chatNewMessage: (payload: ChatNewMessagePayload) => void;
  chatUserJoined: (payload: ChatUserJoinedPayload) => void;
  chatUserLeft: (payload: ChatUserLeftPayload) => void;
  gamePlayersUpdated: (payload: SafeUserInfo[]) => void;
  gameStateUpdated: (payload: TaggedGameView & { forPlayer: boolean }) => void;
  gameWatched: (payload: GamePlayInfo) => void;
  dmOpened: (payload: DMConversationInfo) => void;
  dmNewMessage: (payload: DMNewMessagePayload) => void;
  dmParticipantAdded: (payload: DMConversationInfo) => void;
  dmListResult: (payload: DMConversationInfo[]) => void;
  dmListUpdated: (payload: DMConversationInfo[]) => void;
  dmLeft: (payload: { conversationId: string }) => void;
  dmParticipantLeft: (payload: {
    conversationId: string;
    username: string;
    conversation: DMConversationInfo;
  }) => void;
  dmAccepted: (payload: DMConversationInfo) => void;
  dmParticipantAccepted: (payload: { conversationId: string; username: string }) => void;
  dmDeclined: (payload: { conversationId: string }) => void;
}
