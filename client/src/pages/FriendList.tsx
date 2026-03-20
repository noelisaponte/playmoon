import ConnectionSummaryView from "../components/ConnectionSummaryView.tsx";
import useConnectionList from "../hooks/useConnectionList.ts";

export default function FriendList() {
  const friendList = useConnectionList("friends");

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
                <ConnectionSummaryView {...friend} />
              ))}
            </div>
          )}
        </>
      </div>
    </div>
  );
}
