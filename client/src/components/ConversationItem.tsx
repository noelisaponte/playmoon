import type { ConvoSummary } from "../util/types";
import "./ConversationItem.css";

export default function ConversationItem({
  conversation,
  selected,
  currentUsername,
  onClick,
}: {
  conversation: ConvoSummary;
  selected: boolean;
  currentUsername: string;
  onClick: () => void;
}) {
  const others = conversation.participants.filter((p) => p.user.username !== currentUsername);
  const title =
    others.length === 0
      ? "Just you"
      : others
          .slice(0, 3)
          .map((p) => p.user.display)
          .join(", ") + (others.length > 3 ? ", …" : "");

  const lastMsg = conversation.messages[conversation.messages.length - 1];
  const preview = lastMsg ? lastMsg.text : "No messages yet";

  return (
    <button className={`dm-convo-item ${selected ? "selected" : ""}`} onClick={onClick}>
      <div className="dm-convo-avatar">{title.charAt(0).toUpperCase()}</div>
      <div className="dm-convo-body">
        <div className="dm-convo-title">{title}</div>
        <div className="dm-convo-preview">{preview}</div>
      </div>
    </button>
  );
}
