import { z } from "zod";

/**
 * Video on Uno rules: https://youtu.be/sfeBBVuPLgw?si=rSFqX00JYW5jMI8j
 *
 * The PlayMoon version of UNO is based on the original 108-deck and rules within
 * the original UNO game but not necessarily with the same rules.
 */

/**
 * An Uno card with a color has one of blue, red, green or yellow.
 *
 * Types of Uno cards:
 *   1. Normal: Has a number (0-9) and a color
 *   2. Wild +4: Works with every color
 *   3. +2: Has a color
 *   4. Wild: Works with every color
 *   5. Skip: Has a color
 *   6. Reverse: Has a color
 */
export interface UnoCard {
  type: "normal" | "wild +4" | "+2" | "wild" | "skip" | "reverse";
  number?: number; // from 0 to 9
  color?: "blue" | "red" | "green" | "yellow";
}

/**
 * An Uno state contains a discard pile where the cards played from players' hands are facing up
 * and a draw pile to draw new cards from with all cards face down. Each player has their own hand
 * of cards with only their own cards visible to them.
 *
 * Player 0 is the dealer, and the player left of the dealer goes first (player 1).
 * Every player gets dealt 7 cards from the deck at the start of the game. The remaining deck of
 * cards is placed face down as the discard pile, and the first non-action card from this pile is
 * placed face up to start a new, discard pile. Therefore, a game with 4 players starts out looking
 * like this:
 *
 *     {
 *       drawPile: [UnoCard, UnoCard, ...],
 *       discardPile: [UnoCard (non-action)],
 *       playerHands: {
 *         0: [UnoCard, UnoCard, UnoCard, UnoCard, UnoCard, UnoCard, UnoCard],
 *         1: [UnoCard, UnoCard, UnoCard, UnoCard, UnoCard, UnoCard, UnoCard],
 *         2: [UnoCard, UnoCard, UnoCard, UnoCard, UnoCard, UnoCard, UnoCard],
 *         3: [UnoCard, UnoCard, UnoCard, UnoCard, UnoCard, UnoCard, UnoCard],
 *       },
 *       nextPlayer: 1,
 *       direction: 'cw'
 *     }
 *
 * During the game, the player take turns in a circle until some player has no cards left. When the
 * draw pile runs out of cards, the discard pile (except for its top card) gets shuffled and
 * becomes the new draw pile.
 * Note: Gameplay direction starts out clockwise but can be changed with reverse cards. Also, the
 * current color by default is based on the top discard pile card but can be changed by a player
 * playing a wild or wild +4 card.
 */
export type PlayerHands = { [key: number]: UnoCard[] };
export type UnoColor = "blue" | "red" | "green" | "yellow";

export interface UnoState {
  drawPile: UnoCard[];
  discardPile: UnoCard[];
  playerHands: PlayerHands;
  nextPlayer: number;
  direction: "cw" | "ccw"; // cw = clockwise, ccw = counter-clockwise
  color: UnoColor;
  number: number | null;
}

/**
 * Uno shows each player their own hand but not the other player's hands. They will only see the
 * number of cards each other player has.
 *
 * Someone wins when they have no cards left in their hand. When it is seen that a player's hand is
 * empty (there are 0 cards), the winning player is revealed.
 */
export interface UnoView extends UnoState {
  winner: null | number;
}

/**
 * A move in Uno is a number representing the index of the played card in a player's hand (left to
 * right). Every turn, a player is allowed to play 1 card from their hand, and if they choose not
 * to play, they must draw one card and are allowed to play it if it matches the color or number of
 * the card at the top of the discard pile.
 *
 * EXTENSION: When a player goes from having 2 cards in hand to 1, said player must declare "Uno!"
 *            (that they have 1 card left) before anyone else declares it (must be done before the
 *            next player's play). If the player with 1 card left does not succeed, said player
 *            must draw 2 cards as a penalty.
 * - This is an extension since an Uno button is impractical for speed of gameplay.
 *
 * Action cards (CANNOT BE STACKED):
 *   - +2: The player whose turn comes after the current player must draw 2 cards from the deck
 *         and skips their turn.
 *   - Wild +4: Matches any card in the discard pile and allows the current player to change the
 *              color required starting on the next player's turn.
 *   - Skip: The player whose turn comes after the current player skips their turn.
 *   - Reverse: Gameplay order reverses (from CW - CCW or vice versa).
 *   - Wild: Matches any card in the discard pile and allows the current player to change the color
 *           required starting on the next player's turn.
 * EXTENSION: Only allowed to play a Wild +4 card if no other card in hand matches the current
 *            color. The player whose turn comes after the current player must draw 4 cards from
 *            the deck and skip their turn, or they can challenge the play by playing a card. If
 *            the player of the +4 card truly doesn't have a card that matched the previous color
 *            after revealing their hand, then the challenger must draw 6 cards and lose their
 *            turn. If they do have a matching card, then they must draw 4 cards, and it becomes
 *            the challenger's turn. Regardless of the challenge outcome, the player of the +4
 *            chooses the next required color.
 */
export type UnoMove = z.infer<typeof zUnoMove>;
const handCardNum = z.int().gte(-1);
const handCardColor = z.enum(["blue", "red", "green", "yellow"]); // 4 Uno colors
// Not all cards require a color given
export const zUnoMove = z.tuple([handCardNum, handCardColor.optional()]);

/**
 * List of every kind of unique card in the deck and the full 108-deck unshuffled
 * Detailed Breakdown of a 108-Card Deck:
 *   - Number Cards (76 total): One '0' card per color, and two sets of '1-9' cards per color.
 *   - Action Cards (24 total): Two each of Skip, Reverse, and Draw Two per color.
 *   - Wild Cards (8 total): Four standard "Wild" cards and four "Wild Draw Four" cards.
 */
export const red0: UnoCard = {
  type: "normal",
  number: 0,
  color: "red",
};
export const red1: UnoCard = {
  type: "normal",
  number: 1,
  color: "red",
};
export const red2: UnoCard = {
  type: "normal",
  number: 2,
  color: "red",
};
export const red3: UnoCard = {
  type: "normal",
  number: 3,
  color: "red",
};
export const red4: UnoCard = {
  type: "normal",
  number: 4,
  color: "red",
};
export const red5: UnoCard = {
  type: "normal",
  number: 5,
  color: "red",
};
export const red6: UnoCard = {
  type: "normal",
  number: 6,
  color: "red",
};
export const red7: UnoCard = {
  type: "normal",
  number: 7,
  color: "red",
};
export const red8: UnoCard = {
  type: "normal",
  number: 8,
  color: "red",
};
export const red9: UnoCard = {
  type: "normal",
  number: 9,
  color: "red",
};

export const blue0: UnoCard = {
  type: "normal",
  number: 0,
  color: "blue",
};
export const blue1: UnoCard = {
  type: "normal",
  number: 1,
  color: "blue",
};
export const blue2: UnoCard = {
  type: "normal",
  number: 2,
  color: "blue",
};
export const blue3: UnoCard = {
  type: "normal",
  number: 3,
  color: "blue",
};
export const blue4: UnoCard = {
  type: "normal",
  number: 4,
  color: "blue",
};
export const blue5: UnoCard = {
  type: "normal",
  number: 5,
  color: "blue",
};
export const blue6: UnoCard = {
  type: "normal",
  number: 6,
  color: "blue",
};
export const blue7: UnoCard = {
  type: "normal",
  number: 7,
  color: "blue",
};
export const blue8: UnoCard = {
  type: "normal",
  number: 8,
  color: "blue",
};
export const blue9: UnoCard = {
  type: "normal",
  number: 9,
  color: "blue",
};

export const green0: UnoCard = {
  type: "normal",
  number: 0,
  color: "green",
};
export const green1: UnoCard = {
  type: "normal",
  number: 1,
  color: "green",
};
export const green2: UnoCard = {
  type: "normal",
  number: 2,
  color: "green",
};
export const green3: UnoCard = {
  type: "normal",
  number: 3,
  color: "green",
};
export const green4: UnoCard = {
  type: "normal",
  number: 4,
  color: "green",
};
export const green5: UnoCard = {
  type: "normal",
  number: 5,
  color: "green",
};
export const green6: UnoCard = {
  type: "normal",
  number: 6,
  color: "green",
};
export const green7: UnoCard = {
  type: "normal",
  number: 7,
  color: "green",
};
export const green8: UnoCard = {
  type: "normal",
  number: 8,
  color: "green",
};
export const green9: UnoCard = {
  type: "normal",
  number: 9,
  color: "green",
};

export const yellow0: UnoCard = {
  type: "normal",
  number: 0,
  color: "yellow",
};
export const yellow1: UnoCard = {
  type: "normal",
  number: 1,
  color: "yellow",
};
export const yellow2: UnoCard = {
  type: "normal",
  number: 2,
  color: "yellow",
};
export const yellow3: UnoCard = {
  type: "normal",
  number: 3,
  color: "yellow",
};
export const yellow4: UnoCard = {
  type: "normal",
  number: 4,
  color: "yellow",
};
export const yellow5: UnoCard = {
  type: "normal",
  number: 5,
  color: "yellow",
};
export const yellow6: UnoCard = {
  type: "normal",
  number: 6,
  color: "yellow",
};
export const yellow7: UnoCard = {
  type: "normal",
  number: 7,
  color: "yellow",
};
export const yellow8: UnoCard = {
  type: "normal",
  number: 8,
  color: "yellow",
};
export const yellow9: UnoCard = {
  type: "normal",
  number: 9,
  color: "yellow",
};

export const redSkip: UnoCard = {
  type: "skip",
  color: "red",
};
export const blueSkip: UnoCard = {
  type: "skip",
  color: "blue",
};
export const greenSkip: UnoCard = {
  type: "skip",
  color: "green",
};
export const yellowSkip: UnoCard = {
  type: "skip",
  color: "yellow",
};

export const redReverse: UnoCard = {
  type: "reverse",
  color: "red",
};
export const blueReverse: UnoCard = {
  type: "reverse",
  color: "blue",
};
export const greenReverse: UnoCard = {
  type: "reverse",
  color: "green",
};
export const yellowReverse: UnoCard = {
  type: "reverse",
  color: "yellow",
};

export const redPlus2: UnoCard = {
  type: "+2",
  color: "red",
};
export const bluePlus2: UnoCard = {
  type: "+2",
  color: "blue",
};
export const greenPlus2: UnoCard = {
  type: "+2",
  color: "green",
};
export const yellowPlus2: UnoCard = {
  type: "+2",
  color: "yellow",
};

export const wildPlus4: UnoCard = {
  type: "wild +4",
};

export const wild: UnoCard = {
  type: "wild",
};

export const UNO_DECK: UnoCard[] = [
  red0,
  red1,
  red2,
  red3,
  red4,
  red5,
  red6,
  red7,
  red8,
  red9,
  red1,
  red2,
  red3,
  red4,
  red5,
  red6,
  red7,
  red8,
  red9,
  blue0,
  blue1,
  blue2,
  blue3,
  blue4,
  blue5,
  blue6,
  blue7,
  blue8,
  blue9,
  blue1,
  blue2,
  blue3,
  blue4,
  blue5,
  blue6,
  blue7,
  blue8,
  blue9,
  green0,
  green1,
  green2,
  green3,
  green4,
  green5,
  green6,
  green7,
  green8,
  green9,
  green1,
  green2,
  green3,
  green4,
  green5,
  green6,
  green7,
  green8,
  green9,
  yellow0,
  yellow1,
  yellow2,
  yellow3,
  yellow4,
  yellow5,
  yellow6,
  yellow7,
  yellow8,
  yellow9,
  yellow1,
  yellow2,
  yellow3,
  yellow4,
  yellow5,
  yellow6,
  yellow7,
  yellow8,
  yellow9,
  redSkip,
  redSkip,
  redReverse,
  redReverse,
  redPlus2,
  redPlus2,
  blueSkip,
  blueSkip,
  blueReverse,
  blueReverse,
  bluePlus2,
  bluePlus2,
  greenSkip,
  greenSkip,
  greenReverse,
  greenReverse,
  greenPlus2,
  greenPlus2,
  yellowSkip,
  yellowSkip,
  yellowReverse,
  yellowReverse,
  yellowPlus2,
  yellowPlus2,
  wild,
  wild,
  wild,
  wild,
  wildPlus4,
  wildPlus4,
  wildPlus4,
  wildPlus4,
];
