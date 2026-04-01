import { useParams } from "react-router-dom";
import ConnectionSummaryView from "../components/ConnectionSummaryView.tsx";
import useConnectionList from "../hooks/useConnectionList.ts";

export default function FriendList() {
  const { username } = useParams();
  const friendList = useConnectionList(username!, "friends");

  return (
    <div className="content">
      <div className="spacedSection">
        <h2>Your friends</h2>
        <>
          {"message" in friendList ? (
            friendList.message
          ) : (
            <div className="dottedList">
              {friendList.map((friend) => (
                <ConnectionSummaryView key={friend.username} {...friend} />
              ))}
            </div>
          )}
        </>
      </div>
    </div>
  );
}
