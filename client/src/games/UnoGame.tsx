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
    <div className="unoBoard" style={{ position: "relative" }}>
      {/* Show game state if game is over */}
      {view.winner !== null && (
        <div
          style={{
            position: "absolute",
            top: "25%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            background: "#102813",
            borderRadius: "8px",
            border: "solid 4px #ccc",
            zIndex: 100,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <p
            style={{
              padding: "1rem",
              textAlign: "center",
              fontSize: "1.7rem",
              fontWeight: "bold",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <p style={{ color: "aquamarine" }}>{players[view.winner].display}</p> wins!
          </p>
          <div
            style={{
              display: "flex",
              marginTop: "4rem",
              gap: "2rem",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <div style={{ animation: "3s bounce-rotate infinite" }}>
              <UnoCard card={null} />
            </div>
            <img
              src="/rabbitAndMoon.png"
              style={{ width: "100px", height: "100px", animation: "3s bounce-rotate infinite" }}
            />
            <div style={{ animation: "3s bounce-rotate infinite" }}>
              <UnoCard card={null} />
            </div>
          </div>
        </div>
      )}

      {/* Turn indicator */}
      <div
        style={{
          textAlign: "center",
          position: "absolute",
          left: "0",
          top: "-1px",
          border: "white solid 3px",
          borderRadius: "0 0 16px 0",
          background: "rgba(55, 55, 74, 0.5)",
          padding: "0.7rem",
        }}
      >
        <strong>
          {isMyTurn
            ? "Your turn! Current color: " + view.color
            : `${players[view.nextPlayer]?.display}'s turn`}
        </strong>
      </div>

      {/* Players */}
      <div
        className="horizontalSection flexCenter scrollableX"
        style={{ gap: "8rem", marginTop: "2%" }}
      >
        {/* Left player */}
        {rotatedPlayers.length > 1 && (
          <div className="verticalSection flexCenter" style={{ minWidth: "150px" }}>
            {(() => {
              const info = getPlayerInfo(rotatedPlayers[1]);
              return (
                <div style={{ textAlign: "center" }}>
                  <strong>{info.player.display}</strong>

                  <div>Cards: {info.cardCount}</div>
                </div>
              );
            })()}
          </div>
        )}
        {rotatedPlayers.length > 0 && (
          <div className="verticalSection flexCenter scrollableX">
            {(() => {
              const info = getPlayerInfo(rotatedPlayers[0]);
              return (
                <div style={{ textAlign: "center" }}>
                  <strong>{info.player.display}</strong>

                  <div>Cards: {info.cardCount}</div>
                </div>
              );
            })()}
          </div>
        )}
        {/* Right player */}
        {rotatedPlayers.length > 2 && (
          <div className="verticalSection flexCenter" style={{ minWidth: "150px" }}>
            {(() => {
              const info = getPlayerInfo(rotatedPlayers[2]);
              return (
                <div style={{ textAlign: "center" }}>
                  <strong>{info.player.display}</strong>

                  <div>Cards: {info.cardCount}</div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Middle row with board */}
      {/* Center board */}
      <div className="horizontalSection flexCenter" style={{ gap: "2rem" }}>
        {/* Draw pile */}
        <div style={{ cursor: isMyTurn ? "pointer" : "default" }} onClick={handleDraw}>
          <div style={{ fontSize: "0.8rem", marginBottom: "0.5rem" }}>Draw Pile</div>
          <UnoCard card={null} />
        </div>

        {/* Discard pile */}
        {topCard && (
          <div>
            <div style={{ fontSize: "0.8rem", marginBottom: "0.5rem" }}>Discard Pile</div>
            <UnoCard card={topCard} />
          </div>
        )}
      </div>

      {/* Wild card color selector */}
      {selectedCardIndex !== null && (
        <div
          style={{
            textAlign: "center",
            padding: "1rem",
            background: "#102813",
            borderRadius: "8px",
            position: "absolute",
            border: "solid 4px #ccc",
            top: "30%",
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
                  transformOrigin: "center clamp(350px, 30vw, 650px)",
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
