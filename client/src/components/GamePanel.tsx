import "./GamePanel.css";
import type { GameInfo } from "@gamenite/shared";
import { gameNames } from "../util/consts.ts";
import useLoginContext from "../hooks/useLoginContext.ts";
import GameDispatch from "../games/GameDispatch.tsx";
import useSocketsForGame from "../hooks/useSocketsForGame.ts";
import useTimeSince from "../hooks/useTimeSince.ts";
import UserLink from "./UserLink.tsx";
import ShareGameButton from "./ShareGameButton.tsx";

/**
 * A game panel allows viewing the status and players of a live game
 */
export default function GamePanel({
  gameId,
  type,
  players: initialPlayers,
  createdAt,
  minPlayers,
  createdBy,
  isPrivate,
}: GameInfo) {
  const { user } = useLoginContext();
  const timeSince = useTimeSince();

  const { view, players, userPlayerIndex, hasWatched, joinGame, startGame } = useSocketsForGame(
    gameId,
    initialPlayers,
  );

  return hasWatched ? (
    <div className="gamePanel">
      <div className="gameRoster">
        <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
          <div>
            <h2>{gameNames[type]}</h2>
            <div className="smallAndPrimary">Game room created {timeSince(createdAt)}</div>
            <div className="gameRoster-players" role="list">
              {isPrivate && <div className="smallAndPrimary">Private game: invite only</div>}
              {players.map((player, index) => (
                <div className="gameRoster-player" role="listitem" key={player.username}>
                  <span className="gameRoster-player-index">#{index + 1}</span>
                  {player.username === user.username ? (
                    <span className="gameRoster-player-you">you</span>
                  ) : (
                    <UserLink user={player} />
                  )}
                </div>
              ))}
            </div>
          </div>
          {((isPrivate && createdBy.username === user.username) || !isPrivate) && (
            <div>
              <ShareGameButton gameId={gameId} />
            </div>
          )}
          {
            // If the game hasn't started and user hasn't joined, they can join
            userPlayerIndex < 0 && !view && (
              <div>
                <button className="primary narrow" onClick={joinGame}>
                  Join Game
                </button>
              </div>
            )
          }
          {
            // If the game hasn't started and the user has joined, they can start the game if a minimum number of players are present
            userPlayerIndex >= 0 && !view && (players.length >= minPlayers || type === "uno") && (
              <div>
                <button className="primary narrow" onClick={startGame}>
                  Start Game
                </button>
              </div>
            )
          }
        </div>
      </div>
      {view ? (
        <div className="gameFrame">
          <GameDispatch
            gameId={gameId}
            userPlayerIndex={userPlayerIndex}
            players={players}
            view={view}
          />
        </div>
      ) : (
        <div className="gameFrame waiting content">waiting for game to begin</div>
      )}
    </div>
  ) : (
    <div></div>
  );
}
