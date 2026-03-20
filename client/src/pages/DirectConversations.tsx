import "./DirectConversation.css";
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import useSocketsForDM from "../hooks/useSocketsForDM.ts";
import useLoginContext from "../hooks/useLoginContext.ts";

export default function DirectConversation() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useLoginContext();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const targetUsername = conversationId === "new"
    ? searchParams.get("user")
    : null;
  const resolvedConversationId = conversationId === "new"
    ? null
    : conversationId ?? null;

  const { conversation, messages, handleMessageCreation } = useSocketsForDM(
    resolvedConversationId,
    targetUsername,
  );
  const otherParticipant = conversation?.participants.find(
    (p) => p.username !== user.username,
  );
  const headerTitle = otherParticipant?.username ?? targetUsername ?? "Conversation";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend() {
    const text = input.trim();
    if (!text) return;
    handleMessageCreation(text);
    setInput("");
  }
  return (
    <div className="dm-page">
      <div className="dm-header">
        <button className="dm-back-btn" onClick={() => navigate("/allconversations")}>
          ←
        </button>
        <div className="dm-header-info">
          <div className="dm-header-name">{headerTitle}</div>
        </div>
      </div>

      <div className="dm-messages">
        {messages === null ? (
          <div className="dm-loading">Loading...</div>
        ) : messages.length === 0 ? (
          <div className="dm-empty">No messages yet. Say hello!</div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.createdBy.username === user.username;
            return (
              <div key={msg.messageId} className={`dm-message-row ${isOwn ? "own" : "other"}`}>
                {!isOwn && <div className="dm-message-sender">{msg.createdBy.username}</div>}
                <div className={`dm-bubble ${isOwn ? "own" : "other"}`}>
                  <div className="dm-bubble-content">{msg.text}</div>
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
}