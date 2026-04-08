import "./Game.css";
import { useParams } from "react-router-dom";
import { getGameById } from "../services/gameService.ts";
import { useEffect, useState } from "react";
import type { GameInfo } from "@gamenite/shared";
import ChatPanel from "../components/ChatPanel.tsx";
import GamePanel from "../components/GamePanel.tsx";
import useAuth from "../hooks/useAuth.ts";

export default function Game() {
  const { gameId } = useParams();
  const [game, setGame] = useState<GameInfo | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const auth = useAuth();

  useEffect(() => {
    let ignore = false;
    (async () => {
      // non-nullish assertion is ok here given that Game is only called in a
      // route with `:gameId`
      const game = await getGameById(auth, gameId!);
      if (ignore) return;
      if ("error" in game) {
        setErr(game.error);
        return;
      }
      setGame(game);
    })();
    return () => {
      ignore = true;
    };
  }, [auth, gameId]);

  return err ? (
    <div className="content">
      <p className="error-message">{err}</p>
    </div>
  ) : (
    game && (
      <>
        <div className="gameContainer">
          <GamePanel {...game} />
          <ChatPanel chatId={game.chat} />
        </div>
      </>
    )
  );
}
