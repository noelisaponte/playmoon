import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import useAuth from "./useAuth.ts";
import { getUserSocialInfoForViewer } from "../services/userService.ts";

const FLAG_KEY = "has_new_followers";
const seenKey = (username: string) => `seen_followers_${username}`;

function getSeenFollowers(username: string): Set<string> | null {
  try {
    const raw = localStorage.getItem(seenKey(username));
    if (raw === null) return null;
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return null;
  }
}

/** Called when followers tab is viewed — saves current list and clears flag */
export function markFollowersSeen(username: string, currentFollowers: string[]) {
  localStorage.setItem(seenKey(username), JSON.stringify(currentFollowers));
  localStorage.removeItem(FLAG_KEY);
  window.dispatchEvent(new CustomEvent("followers-seen"));
}

function checkAndFlag(username: string, currentFollowers: string[]) {
  const seen = getSeenFollowers(username);
  if (seen === null) {
    // First visit — store as baseline, no notification
    localStorage.setItem(seenKey(username), JSON.stringify(currentFollowers));
    return;
  }
  if (currentFollowers.some((f) => !seen.has(f))) {
    localStorage.setItem(FLAG_KEY, "true");
    window.dispatchEvent(new CustomEvent("followers-updated"));
  }
}

function subscribe(callback: () => void): () => void {
  window.addEventListener("followers-seen", callback);
  window.addEventListener("followers-updated", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("followers-seen", callback);
    window.removeEventListener("followers-updated", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot(): boolean {
  return localStorage.getItem(FLAG_KEY) === "true";
}

/** Returns whether there is a pending new-follower notification */
export default function useHasNewFollowers(): boolean {
  const auth = useAuth();
  const location = useLocation();

  // Fetch followers on every navigation and compare against stored list
  useEffect(() => {
    getUserSocialInfoForViewer(auth, auth.username).then((res) => {
      if ("error" in res) return;
      const followerNames = (res.followers as Array<{ username: string }>).map((f) => f.username);
      checkAndFlag(auth.username, followerNames);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return useSyncExternalStore(subscribe, getSnapshot);
}
