import "./AllConversations.css";
import { useNavigate } from "react-router-dom";
import useSocketsForDMList from "../hooks/useSocketsForDMList.ts";
import useAddToConversation from "../hooks/useAddToConversation.ts";
import DMSummaryView from "../components/DMSummaryView.tsx";

export default function DMList() {
  const { conversations } = useSocketsForDMList();
  const { createConversation, leaveConversation } = useAddToConversation();
  const navigate = useNavigate();

  function handleCreate() {
    createConversation().then((convId) => {
      navigate(`/dm/${convId}`);
    });
  }

  function handleDelete(conversationId: string) {
    leaveConversation(conversationId);
  }

  return (
    <div className="content">
      <div className="spacedSection">
        <h2>All Conversations</h2>
        <div>
          <button className="primary narrow" onClick={handleCreate}>
            Create New Conversation
          </button>
        </div>
        <>
          {conversations === null || conversations.length === 0 ? (
            <div>No conversations</div>
          ) : (
            <div className="dottedList" role="list">
              {conversations.map((convo) => (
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
        </>
      </div>
    </div>
  );
}
