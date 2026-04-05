import { useParams } from "react-router-dom";
import ConnectionSummaryView from "../components/ConnectionSummaryView.tsx";
import useConnectionList from "../hooks/useConnectionList.ts";

export default function FollowerList() {
  const { username } = useParams();
  const followerList = useConnectionList(username!, "followers");

  return (
    <div className="content">
      <div className="spacedSection">
        <h2>Your followers</h2>
        <>
          {"message" in followerList ? (
            followerList.message
          ) : (
            <div className="dottedList">
              {followerList.map((follower) => (
                <ConnectionSummaryView key={follower.username} {...follower} />
              ))}
            </div>
          )}
        </>
      </div>
    </div>
  );
}
