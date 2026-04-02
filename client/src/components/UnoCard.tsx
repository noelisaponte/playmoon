import type { UnoCard } from "@gamenite/shared";
import { Shuffle, Undo2, Rabbit } from "lucide-react";
import "./UnoCard.css";

export default function UnoCard(props: { card: UnoCard | null }) {
  return props.card ? (
    <div
      style={{
        backgroundColor: props.card.color ?? "black",
        outline: "4px solid " + (props.card.color ?? "black"),
      }}
      className="unoCard"
    >
      {props.card.number !== undefined ? (
        props.card.number
      ) : props.card.type === "wild +4" ? (
        "+4"
      ) : props.card.type === "wild" ? (
        <Shuffle className="iconShadow" size={48} />
      ) : props.card.type === "reverse" ? (
        <Undo2 className="iconShadow" size={48} />
      ) : props.card.type === "+2" ? (
        "+2"
      ) : props.card.type === "skip" ? (
        <Rabbit className="iconShadow" size={48} />
      ) : (
        ""
      )}
    </div>
  ) : (
    <div
      style={{
        backgroundColor: "black",
        outline: "4px solid white",
      }}
      className="unoCard"
    >
      <div
        style={{
          display: "flex",
          transform: "rotate(-0.125turn) scale(0.7, 0.7)",
          paddingRight: "6px",
          paddingTop: "-15px",
          textAlign: "center",
          justifyItems: "start",
          alignItems: "center",
          justifyContent: "center",
        }}
        className="unoFont"
      >
        <p
          style={{
            color: "red",
          }}
        >
          u
        </p>
        <p
          style={{
            color: "green",
          }}
        >
          n
        </p>
        <p
          style={{
            color: "blue",
          }}
        >
          o
        </p>
      </div>
    </div>
  );
}
