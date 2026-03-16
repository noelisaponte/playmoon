import "./AllConversations.css";
import { useEffect, useState } from "react";

// import DMSummaryView from "../components/DMSummaryView.tsx";
// import useMessageList from "../hooks/useMessageList.ts";

export default function ThreadList() {
  // const messageList = useMessageList();

  return (
    <div className="conversations-page">
      <div className="conversations-header">
        <h1 className="conversations-title">Messages</h1>
        <button className="conversations-new-btn">New Message</button>
      </div>
      <div className="conversations-list">
        {/*
        {"message" in messageList ? (
          <div className="conversations-empty">{messageList.message}</div>
        ) : (
          messageList.map((convo) => (
            <DMSummaryView {...convo} key={convo.conversationId} />
          ))
        )}
        */}
      </div>
    </div>
  );
}