import useThreadList from "../hooks/useThreadList.ts";
import ThreadSummaryView from "../components/ThreadSummaryView.tsx";
import { useNavigate } from "react-router-dom";
import useGameList from "../hooks/useGameList.ts";
import GameSummaryView from "../components/GameSummaryView.tsx";
import { handleErrorMessage } from "../util/errorMessages.ts";

export default function Home() {
  const threadList = useThreadList(4);
  const gameList = useGameList(6);
  const navigate = useNavigate();

  return (
    <div className="content">
      <div className="spacedSection">
        <h2>Recent games</h2>
        <div>
          <button
            style={{ margin: "0" }}
            className="primary narrow"
            onClick={() => navigate("/game/new")}
          >
            Create New Game
          </button>
        </div>
        {"message" in gameList ? (
          <div>{handleErrorMessage(gameList.message)}</div>
        ) : (
          <div id="gameList" className="dottedList">
            {gameList.map((game) => (
              <GameSummaryView {...game} key={game.gameId.toString()} />
            ))}
          </div>
        )}
      </div>
      <div className="spacedSection">
        <h2>Recent forum posts</h2>
        <div>
          <button
            style={{ margin: "0" }}
            className="primary narrow"
            onClick={() => navigate("/forum/post/new")}
          >
            Create New Post
          </button>
        </div>
        {"message" in threadList ? (
          <div>{handleErrorMessage(threadList.message)}</div>
        ) : (
          <div id="threadList" role="list" className="dottedList">
            {threadList.map((thread) => (
              <ThreadSummaryView {...thread} key={thread.threadId.toString()} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
