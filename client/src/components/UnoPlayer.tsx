import { type SafeUserInfo } from "@gamenite/shared";
import "./UnoPlayer.css";
export default function UnoPlayer({
  player,
}: {
  player: {
    player: SafeUserInfo;
    cardCount: number;
    isCurrentPlayer: boolean;
    isWinner: boolean;
  } | null;
}) {
  if (!player) return null;
  return (
    <div className="verticalSection flexCenter unoPlayerItem" style={{ minWidth: "150px" }}>
      <div style={{ textAlign: "center" }}>
        <strong>{player.player.display}</strong>
        <div>Cards: {player.cardCount}</div>
      </div>
    </div>
  );
}
