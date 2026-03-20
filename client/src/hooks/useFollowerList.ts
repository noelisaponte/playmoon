// import type { ErrorMsg, UserFollowingInfo } from "@gamenite/shared";
// import { useEffect, useState } from "react";
// import { getUserSocialInfo } from "../services/userService.ts";
// import useAuth from "./useAuth.ts";

// /**
//  * Custom hook to get the list of all followers of a user and decide on an
//  * appropriate message if that list is not available.
//  * @returns A message to display to the user (Loading... or an error message), or a list
//  */
// export default function useFollowerList(): { message: string } | UserFollowingInfo[] {
//   const [followers, setFollowers] = useState<UserFollowingInfo[] | ErrorMsg | null>(null);
//   const userAuth = useAuth();

//   useEffect(() => {
//     getUserSocialInfo(userAuth.username).then(setFollowers);
//   }, [userAuth]);

//   if (!followers) return { message: "Loading..." };
//   if ("error" in followers) return { message: `Error: ${followers.error}` };
//   if (followers.length === 0) return { message: "No followers found..." };
//   return followers;
// }
