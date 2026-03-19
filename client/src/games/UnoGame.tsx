import type { UnoCard as UnoCardType, UnoColor, UnoMove, UnoView } from "@gamenite/shared";
import UnoCard from "../components/UnoCard";
import type { GameProps } from "../util/types";
import { useState } from "react";
import "./UnoGame.css";

export default function UnoGame({
  view,
  players,
  userPlayerIndex,
  makeMove,
}: GameProps<UnoView, UnoMove>) {
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);

  const currentHand = view.playerHands[userPlayerIndex] || [];
  const isMyTurn = view.nextPlayer === userPlayerIndex;
  const topCard = view.discardPile[0];

  /** Check if a card can be played given current rules */
  function canPlayCard(card: UnoCardType): boolean {
    if (card.type === "wild" || card.type === "wild +4") {
      return true;
    }
    if (card.color === view.color) {
      return true;
    }
    if (card.type === "normal" && card.number === view.number) {
      return true;
    }
    return false;
  }

  /** Handle playing a card */
  function handlePlayCard(index: number) {
    if (!isMyTurn) return;
    const card = currentHand[index];

    // If it's a wild card, need to select a color
    if (card.type === "wild" || card.type === "wild +4") {
      setSelectedCardIndex(index);
      return;
    }

    // Otherwise, play the card immediately
    makeMove([index, card.color]);
    setSelectedCardIndex(null);
  }

  /** Handle confirming color selection for wild card */
  function handleConfirmWildCard(color: UnoColor) {
    if (selectedCardIndex === null) return;
    makeMove([selectedCardIndex, color]);
    setSelectedCardIndex(null);
  }

  /** Handle drawing a card */
  function handleDraw() {
    if (!isMyTurn) return;
    makeMove([-1]); // Draw card (invalid index)
  }

  /** Get player info */
  function getPlayerInfo(playerIndex: number) {
    const cardCount = view.playerHands[playerIndex]?.length || 0;
    const player = players[playerIndex];
    const isCurrentPlayer = playerIndex === view.nextPlayer;
    const isWinner = view.winner === playerIndex;

    return { player, cardCount, isCurrentPlayer, isWinner };
  }

  // Determine player positions (relative to user)
  const playerIndices = players.map((_, i) => i);
  const rotatedPlayers = [
    ...playerIndices.slice(userPlayerIndex + 1),
    ...playerIndices.slice(0, userPlayerIndex),
  ];

  return (
    <div className="content spacedSection unoBoard" style={{ position: "relative" }}>
      {/* Show game state if game is over */}
      {view.winner !== null && (
        <div
          style={{ padding: "1rem", textAlign: "center", fontSize: "1.5rem", fontWeight: "bold" }}
        >
          🎉 {players[view.winner].display} wins! 🎉
        </div>
      )}

      {/* Turn indicator */}
      <div style={{ textAlign: "center", marginBottom: "1rem" }}>
        <strong>
          {isMyTurn
            ? "Your turn! Current color: " + view.color
            : `${players[view.nextPlayer]?.display}'s turn`}
        </strong>
      </div>

      {/* Top player (player at index rotatedPlayers[0]) */}
      {rotatedPlayers.length > 0 && (
        <div className="horizontalSection flexCenter scrollableX">
          {(() => {
            const info = getPlayerInfo(rotatedPlayers[0]);
            return (
              <div style={{ textAlign: "center" }}>
                {info.isCurrentPlayer && "👉 "}
                <strong>{info.player.display}</strong>
                {info.isCurrentPlayer && " 👈"}
                <div>Cards: {info.cardCount}</div>
                {info.isWinner && "👑"}
              </div>
            );
          })()}
        </div>
      )}

      {/* Middle row with board */}
      <div
        className="horizontalSection flexCenter scrollableX"
        style={{ gap: "8rem", minHeight: "200px" }}
      >
        {/* Left player */}
        {rotatedPlayers.length > 1 && (
          <div className="verticalSection flexCenter" style={{ minWidth: "150px" }}>
            {(() => {
              const info = getPlayerInfo(rotatedPlayers[1]);
              return (
                <div style={{ textAlign: "center" }}>
                  {info.isCurrentPlayer && "👉 "}
                  <strong>{info.player.display}</strong>
                  {info.isCurrentPlayer && " 👈"}
                  <div>Cards: {info.cardCount}</div>
                  {info.isWinner && "👑"}
                </div>
              );
            })()}
          </div>
        )}

        {/* Center board */}
        <div className="verticalSection flexCenter" style={{ gap: "2rem" }}>
          {/* Draw pile */}
          <div style={{ cursor: isMyTurn ? "pointer" : "default" }} onClick={handleDraw}>
            <div style={{ fontSize: "0.8rem", marginBottom: "0.5rem" }}>Draw Pile</div>
            <div
              style={{
                width: "80px",
                height: "120px",
                background: "#ccc",
                border: "2px solid #999",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
                opacity: isMyTurn ? 1 : 0.6,
              }}
            >
              {view.drawPile.length}
            </div>
          </div>

          {/* Discard pile */}
          {topCard && (
            <div>
              <div style={{ fontSize: "0.8rem", marginBottom: "0.5rem" }}>Discard Pile</div>
              <UnoCard card={topCard} />
            </div>
          )}
        </div>

        {/* Right player */}
        {rotatedPlayers.length > 2 && (
          <div className="verticalSection flexCenter" style={{ minWidth: "150px" }}>
            {(() => {
              const info = getPlayerInfo(rotatedPlayers[2]);
              return (
                <div style={{ textAlign: "center" }}>
                  {info.isCurrentPlayer && "👉 "}
                  <strong>{info.player.display}</strong>
                  {info.isCurrentPlayer && " 👈"}
                  <div>Cards: {info.cardCount}</div>
                  {info.isWinner && "👑"}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Wild card color selector */}
      {selectedCardIndex !== null && (
        <div
          style={{
            textAlign: "center",
            padding: "1rem",
            background: "#f0f0f0",
            borderRadius: "8px",
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 100,
          }}
        >
          <div style={{ marginBottom: "1rem" }}>Select a color:</div>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
            {(["red", "green", "blue", "yellow"] as const).map((color) => (
              <button
                key={color}
                onClick={() => handleConfirmWildCard(color)}
                style={{
                  padding: "0.5rem 1rem",
                  background:
                    color === "red"
                      ? "#e53e3e"
                      : color === "green"
                        ? "#38a169"
                        : color === "blue"
                          ? "#3182ce"
                          : "#ecc94b",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontWeight: "bold",
                  textTransform: "capitalize",
                }}
              >
                {color}
              </button>
            ))}
          </div>
          <button
            onClick={() => setSelectedCardIndex(null)}
            style={{
              padding: "0.5rem 1rem",
              background: "#555",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: "bold",
              textTransform: "capitalize",
              marginTop: "1rem",
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Your hand */}
      <div>
        <div style={{ textAlign: "center", marginBottom: "1rem" }}>
          <strong>Your Cards {!isMyTurn && "(Waiting...)"}</strong>
        </div>
        <div
          style={{
            position: "relative",
            height: "200px",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          {currentHand.map((card, index) => {
            const canPlay = canPlayCard(card);
            const totalCards = currentHand.length;
            const maxRotation = Math.max(Math.min(10 * currentHand.length, 70), 0); // degrees
            const rotationPerCard = maxRotation / Math.max(1, totalCards - 1);
            const cardRotation = (index - (totalCards - 1) / 2) * rotationPerCard;

            return (
              <div
                key={index}
                onClick={() => handlePlayCard(index)}
                style={{
                  filter: canPlay && isMyTurn ? "none" : "brightness(50%)",
                  cursor: canPlay && isMyTurn ? "pointer" : "default",
                  transform: `rotate(${cardRotation}deg)`,
                  transformOrigin: "center 550px",
                  transition: "translate 0.2s, transform 0.2s",
                  position: "absolute",
                }}
                className="card"
              >
                <div
                  style={{
                    transform: selectedCardIndex === index ? "scale(1.1)" : "scale(1)",
                    transition: "transform 0.2s",
                  }}
                >
                  <UnoCard card={card} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
