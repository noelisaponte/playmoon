import "./UnoCard.css";

export default function UnoCard(props: { color: string; value: string }) {
  return (
    <div
      style={{ backgroundColor: props.color, outline: "4px solid " + props.color }}
      className="unoCard"
    >
      {props.value}
    </div>
  );
}
