import type { UnoCard as UnoCardType } from "@gamenite/shared";
import UnoCard from "../components/UnoCard.tsx";
import useNewGameForm from "../hooks/useNewGameForm.ts";
//import { gameNames } from "../util/consts.ts";

import "./NewGame.css";

export default function NewGame() {
  const { gameKey, isPrivate, handleInputChange, err, setIsPrivate, handleSubmit } =
    useNewGameForm();

  const unoHand: (UnoCardType | null)[] = [
    null,
    {
      type: "wild +4",
    },
    {
      type: "normal",
      color: "red",
      number: 1,
    },
  ];

  return (
    <form className="content spacedSection" onSubmit={handleSubmit}>
      <h2>Create new game</h2>
      <div className="gameListHolder">
        <div
          data-game="uno"
          className={`gameItem ${gameKey === "uno" ? "gameItemSelected" : ""}`}
          onClick={() => {
            handleInputChange("uno");
          }}
        >
          <p className="gameItemTitle">Uno</p>
          <div
            style={{
              position: "relative",

              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {unoHand.map((card, index) => {
              const maxRotation = Math.max(Math.min(10 * 3, 70), 0); // degrees
              const rotationPerCard = maxRotation / 1.5;
              const cardRotation = (index - (3 - 1) / 2) * rotationPerCard;

              return (
                <div
                  key={index}
                  style={{
                    transform: `rotate(${cardRotation}deg) scale(0.5)`,
                    transformOrigin: "center 100px",
                    transition: "translate 0.2s, transform 0.2s",
                  }}
                  className="card"
                >
                  <div
                    style={{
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
        <div
          data-game="nim"
          className={`gameItem ${gameKey === "nim" ? "gameItemSelected" : ""}`}
          onClick={() => {
            handleInputChange("nim");
          }}
        >
          <p className="gameItemTitle">Nim</p>
          <div
            style={{
              position: "relative",

              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {["1", "2", "3"].map((take, index) => {
              const maxRotation = Math.max(Math.min(10 * 3, 70), 0); // degrees
              const rotationPerTake = maxRotation / 1.5;
              const cardRotation = (index - (3 - 1) / 2) * rotationPerTake;

              return (
                <div
                  key={index}
                  style={{
                    transform: `rotate(${cardRotation}deg) scale(0.5)`,
                    transformOrigin: "center 100px",
                    transition: "translate 0.2s, transform 0.2s",
                  }}
                  className="card"
                >
                  <div
                    style={{
                      transition: "transform 0.2s",
                    }}
                  >
                    <p
                      style={{
                        fontSize: "108px",
                        textShadow: "2px 2px 10px rgba(200, 200, 100, 0.8)",
                        color: "var(--primary)",
                      }}
                    >
                      {take}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div
          data-game="guess"
          className={`gameItem ${gameKey === "guess" ? "gameItemSelected" : ""}`}
          onClick={() => {
            handleInputChange("guess");
          }}
        >
          <p className="gameItemTitle">Number Guesser</p>
          <div
            style={{
              position: "relative",

              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {["#", "1", "?"].map((take, index) => {
              const maxRotation = Math.max(Math.min(10 * 3, 70), 0); // degrees
              const rotationPerTake = maxRotation / 1.5;
              const cardRotation = (index - (3 - 1) / 2) * rotationPerTake;

              return (
                <div
                  key={index}
                  style={{
                    transform: `rotate(${cardRotation}deg) scale(0.5)`,
                    transformOrigin: "center 100px",
                    transition: "translate 0.2s, transform 0.2s",
                  }}
                  className="card"
                >
                  <div
                    style={{
                      transition: "transform 0.2s",
                    }}
                  >
                    <p
                      style={{
                        fontSize: "108px",
                        textShadow: "2px 2px 10px rgba(200, 200, 100, 0.8)",
                        color: "var(--primary)",
                      }}
                    >
                      {take}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <label className="toggle-row" htmlFor="privateGameToggle">
        <input
          id="privateGameToggle"
          type="checkbox"
          checked={isPrivate}
          onChange={(event) => setIsPrivate(event.target.checked)}
          style={{ display: "none" }}
        />
        <span className={`toggle-track ${isPrivate ? "on" : ""}`}>
          <span className="toggle-thumb" />
        </span>
        <span className="privateGameLabel">Create as private game</span>
      </label>
      <p className="privateGameHelp">
        Private games are not visible to other users unless you invite them.
      </p>
      {err && <p className="error-message">{err}</p>}
      <div>
        <button className="primary narrow">Create New Game</button>
      </div>
    </form>
  );
}
