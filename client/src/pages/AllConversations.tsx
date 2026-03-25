import "./AllConversations.css";
import { useNavigate } from "react-router-dom";
import useSocketsForDMList from "../hooks/useSocketsForDMList.ts";
import useAddToConversation from "../hooks/useAddToConversation.ts";
import DMSummaryView from "../components/DMSummaryView.tsx";

export default function DMList() {
  const { conversations } = useSocketsForDMList();
  const { createConversation } = useAddToConversation();
  const navigate = useNavigate();

  function handleCreate() {
    createConversation().then((convId) => {
      navigate(`/dm/${convId}`);
    });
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
                <DMSummaryView key={convo.conversationId} conversation={convo} />
              ))}
            </div>
          )}
        </>
      </div>
    </div>
  );
}
