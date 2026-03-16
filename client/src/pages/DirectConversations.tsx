import "./DirectConversation.css";
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";

// import useConversation from "../hooks/useConversation.ts";
// import MessageBubble from "../components/MessageBubble.tsx";

export default function DirectConversation() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
 // const { messages, participants, sendMessage } = useConversation(conversationId);
  const [input, setInput] = useState("");
  const currentUserId = "you";//change with Auth
  //const otherParticipants = participants.filter((p) => p !== currentUserId);
 // const headerTitle = otherParticipants.join(", ") || "Conversation";

  return 
/*
(
<div className="dm-page">
      <div className="dm-header">
        <button className="dm-back-btn" onClick={() => navigate("/allconversations")}>
          ←
        </button>
        <div className="dm-header-info">
          <div className="dm-header-name">{headerTitle}</div>
          <div className="dm-header-participants">
            {participants.length} people in this conversation
          </div>
        </div>
      </div>

      <div className="dm-messages">
        {messages.length === 0 ? (
          <div className="dm-empty">No messages yet. Say hello!</div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderId === currentUserId;
            return (
              <div key={msg.id} className={`dm-message-row ${isOwn ? "own" : "other"}`}>
                {!isOwn && <div className="dm-message-sender">{msg.senderId}</div>}
                <div className={`dm-bubble ${isOwn ? "own" : "other"}`}>
                  <div className="dm-bubble-content">{msg.content}</div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="dm-input-bar">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Type a message..."
          className="dm-input"
        />
        <button
          onClick={handleSend}
          className={`dm-send-btn ${input.trim() ? "active" : ""}`}
          disabled={!input.trim()}
        >
          ↑
        </button>
      </div>
    </div>
  );
*/

}