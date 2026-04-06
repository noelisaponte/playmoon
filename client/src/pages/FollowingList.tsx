import ConnectionSummaryView from "../components/ConnectionSummaryView.tsx";
import useConnectionList from "../hooks/useConnectionList.ts";
import { useParams } from "react-router-dom";

export default function FollowingList() {
  //const followingList = useConnectionList("following");
  const { username } = useParams();

  const followingList = useConnectionList(username!, "following");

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
                <ConnectionSummaryView key={following.username} {...following} />
              ))}
            </div>
          )}
        </>
      </div>
    </div>
  );
}
