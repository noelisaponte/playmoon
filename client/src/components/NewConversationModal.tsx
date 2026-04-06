import { useState } from "react";
import { X } from "lucide-react";
import type { SafeUserInfo } from "@gamenite/shared";
import useAuth from "../hooks/useAuth.ts";
import useConnectionList from "../hooks/useConnectionList.ts";
import useAddToConversation from "../hooks/useAddToConversation.ts";
import ConnectionSummaryView from "./ConnectionSummaryView.tsx";
import "../pages/Connections.css";
import "./NewConversationModal.css";

type Tab = "friends" | "followers" | "following";

const TABS: { key: Tab; label: string }[] = [
  { key: "friends", label: "Friends" },
  { key: "followers", label: "Followers" },
  { key: "following", label: "Following" },
];

interface Props {
  onClose: () => void;
  onCreated: (convId: string) => void;
}

export default function NewConversationModal({ onClose, onCreated }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("friends");
  const [selected, setSelected] = useState<SafeUserInfo[]>([]);
  const [creating, setCreating] = useState(false);
  const auth = useAuth();

  const friends = useConnectionList(auth.username, "friends");
  const followers = useConnectionList(auth.username, "followers");
  const following = useConnectionList(auth.username, "following");
  const { createConversation, addToExisting } = useAddToConversation();

  const lists = { friends, followers, following };
  const activeList = lists[activeTab];

  function toggleUser(u: SafeUserInfo) {
    setSelected((prev) =>
      prev.some((s) => s.username === u.username)
        ? prev.filter((s) => s.username !== u.username)
        : [...prev, u],
    );
  }

  async function handleCreate() {
    if (selected.length === 0 || creating) return;
    setCreating(true);
    const convId = await createConversation();
    for (const u of selected) {
      await addToExisting(convId, u.username);
    }
    setCreating(false);
    onCreated(convId);
  }

  return (
    <div className="ncm-overlay" onClick={onClose}>
      <div className="ncm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ncm-header">
          <span className="ncm-title">New Conversation</span>
          <button className="ncm-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="connections-tabs">
          {TABS.map(({ key, label }) => {
            const list = lists[key];
            const count = "message" in list ? null : list.length;
            return (
              <button
                key={key}
                className={`connections-tab ${activeTab === key ? "active" : ""}`}
                onClick={() => setActiveTab(key)}
              >
                {label}
                {count !== null && (
                  <span className="connections-tab-count">{count}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="connections-list-container ncm-list">
          {"message" in activeList ? (
            <div className="connections-empty">{activeList.message}</div>
          ) : (
            <div className="connections-list" role="list">
              {activeList.map((u) => (
                <ConnectionSummaryView
                  key={u.username}
                  {...u}
                  allowFollow={false}
                  onSelect={() => toggleUser(u)}
                  selected={selected.some((s) => s.username === u.username)}
                />
              ))}
            </div>
          )}
        </div>

        {selected.length > 0 && (
          <div className="ncm-chips">
            {selected.map((u) => (
              <div key={u.username} className="ncm-chip">
                <span>{u.display ?? u.username}</span>
                <button className="ncm-chip-remove" onClick={() => toggleUser(u)}>
                  <X size={11} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="ncm-footer">
          <button className="secondary narrow" onClick={onClose} disabled={creating}>
            Cancel
          </button>
          <button
            className="primary narrow"
            onClick={() => void handleCreate()}
            disabled={selected.length === 0 || creating}
          >
            {creating ? "Creating…" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
