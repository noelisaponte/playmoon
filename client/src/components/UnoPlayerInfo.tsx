import type { SafeUserInfo } from "@gamenite/shared";

export default function UnoPlayerInfo(props: {
  player: SafeUserInfo;
  cardCount: number;
  isCurrentPlayer: boolean;
  isWinner: boolean;
}) {
  return (
    <div style={{ textAlign: "center" }}>
      <strong>{props.player.display}</strong>

      <div>Cards: {props.cardCount}</div>
      {props.isWinner && "👑"}
    </div>
  );
}
