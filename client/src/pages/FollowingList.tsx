import ConnectionSummaryView from "../components/ConnectionSummaryView.tsx";
import useConnectionList from "../hooks/useConnectionList.ts";

export default function FollowingList() {
  const followingList = useConnectionList("following");

  return (
    <div className="content">
      <div className="spacedSection">
        <h2>People you follow</h2>
        <>
          {"message" in followingList ? (
            followingList.message
          ) : (
            <div className="dottedList">
              {followingList.map((following) => (
                <ConnectionSummaryView {...following} />
              ))}
            </div>
          )}
        </>
      </div>
    </div>
  );
}
