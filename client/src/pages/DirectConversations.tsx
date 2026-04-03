import "./DirectConversation.css";
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import useSocketsForDM from "../hooks/useSocketsForDM.ts";
import useLoginContext from "../hooks/useLoginContext.ts";
import useAddToConversation from "../hooks/useAddToConversation.ts";
import { MoveLeft, MoveUp } from "lucide-react";
import AutoLink from "../components/AutoLink.tsx";

export default function DirectConversation() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const { user } = useLoginContext();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const { conversation, messages, handleMessageCreation } = useSocketsForDM(conversationId ?? "");
  const { leaveConversation } = useAddToConversation();
  const otherParticipants = conversation?.participants.filter(
    (p) => p.user.username !== user.username,
  );
  const headerTitle = otherParticipants?.map((p) => p.user.display).join(", ") ?? "Conversation";

  useEffect(() => {
    if (!conversationId) {
      navigate("/dm");
    }
  }, [conversationId, navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend() {
    const text = input.trim();
    if (!text) return;
    handleMessageCreation(text);
    setInput("");
  }

  if (!conversationId) {
    return null;
  }

  function handleLeave() {
    if (!conversationId) return;
    leaveConversation(conversationId).then(() => navigate("/dm"));
  }

  return (
    <div className="dm-page">
      <div className="dm-header">
        <button className="dm-back-btn" onClick={() => navigate("/dm")}>
          <MoveLeft />
        </button>
        <div className="dm-header-info">
          <div className="dm-header-name">{headerTitle}</div>
        </div>
        <button className="dm-leave-btn" onClick={handleLeave}>
          Leave
        </button>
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
              <div>
                <div key={msg.messageId} className={`dm-message-row ${isOwn ? "own" : "other"}`}>
                  <div className={`dm-bubble ${isOwn ? "own" : "other"}`}>
                    <div className="dm-bubble-content">
                      <AutoLink text={msg.text} />
                    </div>
                  </div>
                </div>
                {!isOwn && <div className="dm-message-sender">{msg.createdBy.display}</div>}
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
          <MoveUp />
        </button>
      </div>
    </div>
  );
}
