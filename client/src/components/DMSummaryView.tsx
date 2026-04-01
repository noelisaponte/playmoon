import "./DMSummaryView.css";
import useLoginContext from "../hooks/useLoginContext.ts";
import { useNavigate } from "react-router-dom";
import type { DMConversationInfo } from "@gamenite/shared/src/dm.types.ts";
interface DMListProps {
  conversation: DMConversationInfo;
}

export default function DMSummaryView({ conversation }: DMListProps) {
  const { user } = useLoginContext();
  const navigate = useNavigate();
  const otherUsersList = conversation.participants.filter((p) => p.user.username !== user.username);
  let displayName = "";
  switch (otherUsersList.length) {
    case 0:
      displayName = "Unknown";
      break;
    case 1:
      displayName = otherUsersList[0].user.username;
      break;
    case 2:
      displayName = otherUsersList[0].user.username + ", " + otherUsersList[1].user.username;
      break;
    case 3:
      displayName =
        otherUsersList[0].user.username +
        ", " +
        otherUsersList[1].user.username +
        ", " +
        otherUsersList[2].user.username;
      break;
    default:
      displayName =
        otherUsersList[0].user.username +
        ", " +
        otherUsersList[1].user.username +
        ", " +
        otherUsersList[2].user.username +
        ", ...";
  }
  function handleClick() {
    navigate(`/dm/${conversation.conversationId}`);
  }

  return (
    <div className="dm-summary" onClick={handleClick}>
      <div className="dm-summary-avatar">{displayName.charAt(0).toUpperCase()}</div>
      <div className="dm-summary-content">
        <div className="dm-summary-top">
          <span className="dm-summary-name">{displayName}</span>
        </div>
      </div>
    </div>
  );
}
