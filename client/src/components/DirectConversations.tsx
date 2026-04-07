import "./DirectConversation.css";
import { useEffect, useState, useRef } from "react";
import useSocketsForDM from "../hooks/useSocketsForDM.ts";
import useLoginContext from "../hooks/useLoginContext.ts";
import useAddToConversation from "../hooks/useAddToConversation.ts";
import AutoLink from "./AutoLink.tsx";
import { MoveUp, UserPlus } from "lucide-react";
import AddToConversationModal from "./AddToConversationModal.tsx";

export default function DirectConversation({
  conversationId,
  onLeave,
  onMessage,
}: {
  conversationId: string;
  onLeave: () => void;
  onMessage?: () => void;
}) {
  const { user } = useLoginContext();
  const { leaveConversation } = useAddToConversation();
  const { conversation, messages, handleMessageCreation } = useSocketsForDM(
    conversationId,
    onMessage,
  );
  const [input, setInput] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const otherParticipants = conversation?.participants.filter(
    (p) => p.user.username !== user.username,
  );
  const headerTitle = otherParticipants?.map((p) => p.user.display).join(", ") ?? "Conversation";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend() {
    const text = input.trim();
    if (!text) return;
    handleMessageCreation(text);
    setInput("");
  }

  function handleLeave() {
    leaveConversation(conversationId).then(() => onLeave());
  }

  return (
    <div className="dm-panel">
      <div className="dm-panel-header">
        <div className="dm-panel-header-name">{headerTitle}</div>
        <div className="dm-panel-header-actions">
          <button className="dm-add-btn" onClick={() => setShowAddModal(true)} title="Add people">
            <UserPlus size={15} />
          </button>
          <button className="dm-leave-btn" onClick={handleLeave}>
            Leave
          </button>
        </div>
      </div>

      {showAddModal && (
        <AddToConversationModal
          conversationId={conversationId}
          existingUsernames={conversation?.participants.map((p) => p.user.username) ?? []}
          onClose={() => setShowAddModal(false)}
          onAdded={() => setShowAddModal(false)}
        />
      )}

      <div className="dm-panel-messages">
        {messages === null ? (
          <div className="dm-loading">Loading…</div>
        ) : messages.length === 0 ? (
          <div className="dm-empty">No messages yet. Say hello!</div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.createdBy.username === user.username;
            return (
              <div key={msg.messageId}>
                <div className={`dm-message-row ${isOwn ? "own" : "other"}`}>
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
          placeholder="Type a message…"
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
