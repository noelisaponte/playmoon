import type { ErrorMsg, SafeUserInfo } from "@gamenite/shared";
import { useEffect, useState } from "react";
import { getUserSocialInfoForViewer } from "../services/userService.ts";
import useAuth from "./useAuth.ts";

/**
 * Custom hook to get the list of all connections (friends, followers xor following) of a user
 * and decide on an appropriate message if that list is not available.
 * @returns A message to display to the user (Loading... or an error message), or a list
 */
export default function useConnectionList(
  username: string,
  connectionType: string,
): { message: string } | SafeUserInfo[] {
  const [connections, setConnections] = useState<SafeUserInfo[] | ErrorMsg | null>(null);
  const userAuth = useAuth();

  useEffect(() => {
    const fetchConnections = async () => {
      const userSocialInfo = await getUserSocialInfoForViewer(userAuth, username);

      if ("error" in userSocialInfo) {
        setConnections(userSocialInfo);
      } else {
        switch (connectionType) {
          case "followers":
            setConnections(userSocialInfo.followers);
            break;
          case "following":
            setConnections(userSocialInfo.following);
            break;
          default:
            if (userSocialInfo.friends) {
              setConnections(userSocialInfo.friends);
            }
        }
      }
    };

    fetchConnections();
  }, [username, connectionType, userAuth]);

  if (!connections) return { message: "Loading..." };
  if ("error" in connections) return { message: `Error: ${connections.error}` };
  if (connections.length === 0) return { message: `No ${connectionType} found...` };
  return connections;
}
