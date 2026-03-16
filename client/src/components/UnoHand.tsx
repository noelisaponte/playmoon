import UnoCard from "./UnoCard";

export default function UnoHand(props: {
  cards: { color: string; value: string }[];
  orientation: "horizontal" | "vertical";
  playerName: string;
}) {
  return (
    <div
      className={
        props.orientation === "horizontal"
          ? "horizontalSection flexCenter scrollableX"
          : "verticalSection flexCenter scrollableY"
      }
    >
      {props.cards.map((card, index) => (
        <UnoCard key={index} color={card.color} value={card.value} />
      ))}
    </div>
  );
}
