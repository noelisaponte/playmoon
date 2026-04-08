/**
 * Maps raw server error messages to user-friendly strings.
 * Call this wherever a server message is rendered in the UI.
 */
export function handleErrorMessage(message: string): string {
  if (message.toLowerCase().includes("forbidden")) {
    return "Please log in again, your session has expired.";
  }
  return message;
}
