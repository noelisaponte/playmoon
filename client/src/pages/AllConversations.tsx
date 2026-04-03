import "./AllConversations.css";
import { useNavigate } from "react-router-dom";
import useSocketsForDMList from "../hooks/useSocketsForDMList.ts";
import useAddToConversation from "../hooks/useAddToConversation.ts";
import DMSummaryView from "../components/DMSummaryView.tsx";
import useLoginContext from "../hooks/useLoginContext.ts";

export default function DMList() {
  const { conversations } = useSocketsForDMList();
  const { acceptConversation, declineConversation, leaveConversation } = useAddToConversation();
  const navigate = useNavigate();
  const { user } = useLoginContext();

  const pending =
    conversations?.filter((convo) =>
      convo.participants.some((p) => p.user.username === user.username && p.status === "pending"),
    ) ?? [];

  const accepted =
    conversations?.filter((convo) =>
      convo.participants.some((p) => p.user.username === user.username && p.status === "accepted"),
    ) ?? [];

  function handleDelete(conversationId: string) {
    leaveConversation(conversationId);
  }

  function handleAccept(conversationId: string) {
    acceptConversation(conversationId).then(() => {
      navigate(`/dm/${conversationId}`);
    });
  }

  function handleDecline(conversationId: string) {
    declineConversation(conversationId);
  }

  return (
    <div className="content">
      <div className="spacedSection">
        <h2>All Conversations</h2>
        <p>Please go to another user's profile to create and add them to a conversation.</p>
        <hr className="spacer" />
        {pending.length > 0 && (
          <>
            <h3>Pending Requests</h3>
            <div className="dottedList" role="list">
              {pending.map((convo) => (
                <div key={convo.conversationId} className="dm-list-row">
                  <DMSummaryView conversation={convo} />
                  <div className="dm-list-actions">
                    <button
                      className="dm-accept-btn"
                      onClick={() => handleAccept(convo.conversationId)}
                    >
                      Accept
                    </button>
                    <button
                      className="dm-decline-btn"
                      onClick={() => handleDecline(convo.conversationId)}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        <hr className="spacer" />
        <h3>Conversations</h3>
        {accepted.length === 0 ? (
          <div>No conversations</div>
        ) : (
          <div className="dottedList" role="list">
            {accepted.map((convo) => (
              <div key={convo.conversationId} className="dm-list-row">
                <DMSummaryView conversation={convo} />
                <button
                  className="dm-delete-btn"
                  onClick={() => handleDelete(convo.conversationId)}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
