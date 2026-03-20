import type { UnoCard } from "@gamenite/shared";
import { Shuffle, Undo2, Rabbit } from "lucide-react";
import "./UnoCard.css";

export default function UnoCard(props: { card: UnoCard }) {
  return (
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
        <Shuffle />
      ) : props.card.type === "reverse" ? (
        <Undo2 />
      ) : props.card.type === "+2" ? (
        "+2"
      ) : props.card.type === "skip" ? (
        <Rabbit />
      ) : (
        ""
      )}
    </div>
  );
}
