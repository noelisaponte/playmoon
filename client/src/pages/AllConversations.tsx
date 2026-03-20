import "./AllConversations.css";
import {useNavigate} from "react-router-dom";
import useSocketsForDMList from "../hooks/useSocketsForDMList.ts";
import DMSummaryView from "../components/DMSummaryView.tsx";

export default function DMList() {
    const { conversations } = useSocketsForDMList();
    const navigate = useNavigate();

  return (
 <div className="content">
      <div className="spacedSection">
        <h2>All Conversations</h2>
        <div>
          <button className="primary narrow" onClick={() => navigate("/dm/create")}>
            Create New Conversation
          </button>
        </div>
        <>
          {conversations === null ? (
            <div> Loading...</div>
          ): conversations.length === 0 ? (
            <div> No conversations</div>
          ) : (
            <div className="dottedList" role="list"> 
            {conversations.map((convo) => (
              <DMSummaryView
              key = {convo.conversationId}
              conversation = {convo}
              />
            ))}
            </div>
          )}
        </>
      </div>
    </div>
  );
}