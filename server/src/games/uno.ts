import { GameService } from "./gameServiceManager.ts";
import { type UnoState, type UnoView } from "@gamenite/shared";
import { type GameLogic } from "./gameLogic.ts";

// function shuffleDeck(): UnoCard[] {
//   return [];
// }
// function dealPlayerCards(shuffledDeck: UnoCard[], numPlayers: number): number {
//   return 0;
// }
// while card type is action...

export const unoLogic: GameLogic<UnoState, UnoView> = {
  minPlayers: 1,
  maxPlayers: 4,
  start: (numPlayers) => {
    //const shuffledDeck = shuffleDeck();
    //const startingPlayerHands = dealPlayerCards(shuffledDeck, numPlayers);
    return {
      drawPile: [], //shuffledDeck.slice(numPlayers * 7)
      discardPile: [],
      playerHands: { 0: [] },
      nextPlayer: 1,
      direction: "cw",
      color: "blue", // firstNonActionCard.color
    };
  },
  update: (state, payload, playerIndex) => {
    return {
      drawPile: [],
      discardPile: [],
      playerHands: { 0: [] },
      nextPlayer: 1,
      direction: "cw",
      color: "blue",
    };
  },
  isDone: ({ playerHands }) => false,
  viewAs: (state) => {
    return {
      drawPile: state.drawPile,
      discardPile: state.discardPile,
      playerHands: state.playerHands,
      nextPlayer: state.nextPlayer,
      direction: state.direction,
      color: state.color,
      winner: null,
    };
  },
  tagView: (view) => ({ type: "uno", view }),
  describeMove: (
    prevState: UnoState,
    newState: UnoState,
    movePayload: unknown,
    playerIndex: number,
  ) => {
    return "";
  },
};

export const unoGameService = new GameService<UnoState, UnoView>(unoLogic);
