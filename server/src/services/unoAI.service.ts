import type { UnoCard, UnoColor, UnoMove, UnoState } from "@gamenite/shared";

/**
 * Given the current game state and which player
 * index the AI occupies, returns a move to make.
 *
 * Strategy priority (highest -> lowest):
 *   1. Play a +2 to force the next player to draw
 *   2. Play a Skip to skip the next player
 *   3. Play a Reverse to change direction
 *   4. Play a matching color card
 *   5. Play a matching number card
 *   6. Play a Wild +4 (save for when nothing else works)
 *   7. Play a Wild
 *   8. Draw a card
 */
export function makeMove(state: UnoState, playerIndex: number): UnoMove {
  const hand = state.playerHands[playerIndex] ?? [];

  return (
    tryPlayPlus2(hand, state) ??
    tryPlaySkip(hand, state) ??
    tryPlayReverse(hand, state) ??
    tryPlayColorMatch(hand, state) ??
    tryPlayNumberMatch(hand, state) ??
    tryPlayWildPlus4(hand) ??
    tryPlayWild(hand) ??
    drawCard()
  );
}

// strats

// Returns the index of the first card in hand that passes the predicate, or -1.
function findCard(hand: UnoCard[], predicate: (card: UnoCard) => boolean): number {
  return hand.findIndex(predicate);
}

// Picks the color the AI holds the most of (used when playing a wild).
function mostCommonColor(hand: UnoCard[]): UnoColor {
  const counts: Record<UnoColor, number> = { red: 0, green: 0, blue: 0, yellow: 0 };
  for (const card of hand) {
    if (card.color) counts[card.color]++;
  }
  return (Object.entries(counts) as [UnoColor, number][]).reduce((best, curr) =>
    curr[1] > best[1] ? curr : best,
  )[0];
}

// Play a +2 card matching the current color.
function tryPlayPlus2(hand: UnoCard[], state: UnoState): UnoMove | null {
  const index = findCard(hand, (c) => c.type === "+2" && c.color === state.color);
  if (index === -1) return null;
  return [index];
}

// Play a Skip card matching the current color.
function tryPlaySkip(hand: UnoCard[], state: UnoState): UnoMove | null {
  const index = findCard(hand, (c) => c.type === "skip" && c.color === state.color);
  if (index === -1) return null;
  return [index];
}

// Play a Reverse card matching the current color.
function tryPlayReverse(hand: UnoCard[], state: UnoState): UnoMove | null {
  const index = findCard(hand, (c) => c.type === "reverse" && c.color === state.color);
  if (index === -1) return null;
  return [index];
}

// Play a normal number card that matches the current number.
function tryPlayNumberMatch(hand: UnoCard[], state: UnoState): UnoMove | null {
  const index = findCard(hand, (c) => c.type === "normal" && c.number === state.number);
  if (index === -1) return null;
  return [index];
}

// Play a normal color card that matches the current color.
function tryPlayColorMatch(hand: UnoCard[], state: UnoState): UnoMove | null {
  const index = findCard(hand, (c) => c.color === state.color);
  if (index === -1) return null;
  return [index];
}

// Play a Wild +4, choosing the most common color in hand.
function tryPlayWildPlus4(hand: UnoCard[]): UnoMove | null {
  const index = findCard(hand, (c) => c.type === "wild +4");
  if (index === -1) return null;
  return [index, mostCommonColor(hand)];
}

// Play a Wild, choosing the most common color in hand.
function tryPlayWild(hand: UnoCard[]): UnoMove | null {
  const index = findCard(hand, (c) => c.type === "wild");
  if (index === -1) return null;
  return [index, mostCommonColor(hand)];
}

// If nothing else, just draw a card.
function drawCard(): UnoMove {
  return [-1];
}
