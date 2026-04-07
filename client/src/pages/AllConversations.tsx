import "./AllConversations.css";
import { useState } from "react";
import useSocketsForDMList from "../hooks/useSocketsForDMList.ts";
import useAddToConversation from "../hooks/useAddToConversation.ts";
import useLoginContext from "../hooks/useLoginContext.ts";
import DirectConversation from "../components/DirectConversations.tsx";
import NewConversationModal from "../components/NewConversationModal.tsx";
import type { ConvoSummary } from "../util/types.ts";
import ConversationItem from "../components/ConversationItem.tsx";
import { useParams } from "react-router-dom";
import { SquarePen } from "lucide-react";

export default function AllConversations() {
  const { conversations, refresh } = useSocketsForDMList();
  const { acceptConversation, declineConversation } = useAddToConversation();
  const { user } = useLoginContext();
  const { id } = useParams();
  const [selectedId, setSelectedId] = useState<string | null>(id ?? null);
  const [showNewModal, setShowNewModal] = useState(false);

  const pending =
    (conversations as ConvoSummary[] | null)?.filter((c) =>
      c.participants.some((p) => p.user.username === user.username && p.status === "pending"),
    ) ?? [];

  const accepted =
    (conversations as ConvoSummary[] | null)?.filter((c) =>
      c.participants.some((p) => p.user.username === user.username && p.status === "accepted"),
    ) ?? [];

  function handleAccept(conversationId: string) {
    acceptConversation(conversationId).then(() => setSelectedId(conversationId));
  }

  return (
    <div className="dm-split">
      {/* Left: conversation list */}
      <div className="dm-split-list">
        <div className="dm-split-list-header">Direct Messages</div>

        <div className="dm-split-list-content">
          {conversations === null ? (
            <div className="dm-loading">Loading…</div>
          ) : (
            <>
              {pending.length > 0 && (
                <div className="dm-pending-section">
                  <div className="dm-section-label">Pending</div>
                  {pending.map((c) => (
                    <div key={c.conversationId} className="dm-pending-item">
                      <ConversationItem
                        conversation={c}
                        selected={false}
                        currentUsername={user.username}
                        onClick={() => {}}
                      />
                      <div className="dm-pending-actions">
                        <button
                          className="dm-accept-btn"
                          onClick={() => handleAccept(c.conversationId)}
                        >
                          Accept
                        </button>
                        <button
                          className="dm-decline-btn"
                          onClick={() => declineConversation(c.conversationId)}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {accepted.length === 0 ? (
                <div className="dm-list-empty">No conversations yet.</div>
              ) : (
                <div className="dm-convo-list">
                  {accepted.map((c) => (
                    <ConversationItem
                      key={c.conversationId}
                      conversation={c}
                      selected={selectedId === c.conversationId}
                      currentUsername={user.username}
                      onClick={() => setSelectedId(c.conversationId)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="dm-split-list-footer">
          <button className="dm-new-convo-btn" onClick={() => setShowNewModal(true)}>
            <SquarePen size={15} />
            New Conversation
          </button>
        </div>
      </div>

      {showNewModal && (
        <NewConversationModal
          onClose={() => setShowNewModal(false)}
          onCreated={(convId) => {
            setShowNewModal(false);
            setSelectedId(convId);
            refresh();
          }}
        />
      )}

      {/* Right: DM panel */}
      <div className="dm-split-panel">
        {selectedId ? (
          <DirectConversation
            conversationId={selectedId}
            onLeave={() => setSelectedId(null)}
            onMessage={refresh}
          />
        ) : (
          <div className="dm-split-placeholder">Select a conversation to see it here</div>
        )}
      </div>
    </div>
  );
}
