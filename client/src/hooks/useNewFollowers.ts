import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";

const flagKey = "has_new_followers";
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
  localStorage.removeItem(flagKey);
  window.dispatchEvent(new CustomEvent("followers-seen"));
}

/**
 * Compare freshly loaded followers against the stored list.
 * Sets the flag and fires an event if new followers are found.
 */
export function detectNewFollowers(username: string, currentFollowers: string[]) {
  const seen = getSeenFollowers(username);
  if (seen === null) {
    localStorage.setItem(seenKey(username), JSON.stringify(currentFollowers));
    return;
  }
  if (currentFollowers.some((f) => !seen.has(f))) {
    localStorage.setItem(flagKey, "true");
    window.dispatchEvent(new CustomEvent("followers-updated"));
  }
}

// useSyncExternalStore helpers — read from localStorage, re-run on custom events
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
  return localStorage.getItem(flagKey) === "true";
}

/** Returns whether there is a pending new-follower notification */
export default function useHasNewFollowers(): boolean {
  // useLocation subscribes this hook to route changes, causing a re-read on each navigation
  useLocation();
  return useSyncExternalStore(subscribe, getSnapshot);
}
