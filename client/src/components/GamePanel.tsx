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
        <div style={{ display: "flex", gap: "1rem" }}>
          <div>
            <h2>{gameNames[type]}</h2>
            <div className="smallAndGray">Game room created {timeSince(createdAt)}</div>
            {isPrivate && <div className="smallAndGray">Private game: invite only</div>}
            <div
              className="dottedList"
              style={{
                alignItems: "baseline",
              }}
              role="list"
            >
              {players.map((player, index) => (
                <div className="dottedListItem" role="listitem" key={player.username}>
                  {player.username === user.username ? (
                    `you are player #${index + 1}`
                  ) : (
                    <span>
                      Player #{index + 1} is <UserLink user={player} />
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          {isPrivate && createdBy.username === user.username && <ShareGameButton gameId={gameId} />}
          {
            // If the game hasn't started and user hasn't joined, they can join
            userPlayerIndex < 0 && !view && (
              <button className="primary narrow" onClick={joinGame}>
                Join Game
              </button>
            )
          }
          {
            // If the game hasn't started and the user has joined, they can start the game if a minimum number of players are present
            userPlayerIndex >= 0 && !view && (players.length >= minPlayers || type === "uno") && (
              <button className="primary narrow" onClick={startGame}>
                Start Game
              </button>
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
