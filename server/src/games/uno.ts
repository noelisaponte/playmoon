import { GameService } from "./gameServiceManager.ts";
import {
  UNO_DECK,
  type UnoState,
  type UnoView,
  type UnoCard,
  type PlayerHands,
  zUnoMove,
} from "@gamenite/shared";
import { type GameLogic } from "./gameLogic.ts";

/**
 * Shuffles the full Uno deck randomly before dealing cards and starting the game.
 * @returns - sorted Uno deck
 */
// function shuffleDeck(): UnoCard[] {
//   return UNO_DECK.sort(() => Math.random() - 0.5);
// }
function shuffleDeck(): UnoCard[] {
  const deck = [...UNO_DECK];

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
}

/**
 * Deals Uno cards to all players in the game from the full, shuffled deck.
 * @param shuffledDeck - the Uno deck after random shuffling
 * @param numPlayers - the number of players that will play Uno
 * @returns - the set of hands dealt to all players
 */
function dealPlayerCards(shuffledDeck: UnoCard[], numPlayers: number): PlayerHands {
  const playerHands: PlayerHands = {};
  for (let playerIndex: number = 0; playerIndex < numPlayers; playerIndex++) {
    playerHands[playerIndex] = shuffledDeck.slice(playerIndex * 7, playerIndex * 7 + 7);
  }
  return playerHands;
}

/**
 * Goes through the shuffled deck after dealing player cards until it finds a non-action
 * card to start the discard pile. The index returned is the placement of this card to get
 * rid of for the final draw pile.
 * @param drawPile - the pile of Uno cards to be drawn from
 * @returns - the card starting the discard pile and its distance from the top of the
 * draw pile face down
 */
function drawFirstNonActionCard(drawPile: UnoCard[]): [UnoCard, number] {
  let idx = 0;
  let card = null;
  while (card === null || card.type !== "normal") {
    card = drawPile[idx];
    idx += 1;
  }
  return [card, idx - 1];
}

function updateAchievements(state: UnoState) {

  /*
  complete your first game of UNO
win a game of UNO
have 4 draw 4s in your hand at one time
Have at least 4 cards of the same color in your hand
have at least 4 cards of the same number in your hand
be in a game of 4 players
Lose a game of UNO
*/

  return null;
}

/**
 * Describes the given Uno card played during the game.
 * @param playedCard - the Uno card most recently played
 * @returns - a description of the kind of card played
 */
function cardDescription(playedCard: UnoCard): string {
  if (playedCard.type === "normal") {
    return `${playedCard.color} ${playedCard.number}`;
  } else if (playedCard.type === "wild" || playedCard.type === "wild +4") {
    return `${playedCard.type}`;
  } else {
    return `${playedCard.color} ${playedCard.type}`;
  }
}

export const unoLogic: GameLogic<UnoState, UnoView> = {
  minPlayers: 1,
  maxPlayers: 4,
  start: (numPlayers) => {
    const shuffledDeck = shuffleDeck();
    const startingPlayerHands = dealPlayerCards(shuffledDeck, numPlayers);
    const drawPile = shuffledDeck.slice(numPlayers * 7);
    // card itself and index in the initial draw pile
    const firstNonActionCard = drawFirstNonActionCard(drawPile);
    return {
      drawPile: [
        ...drawPile.slice(0, firstNonActionCard[1]),
        ...drawPile.slice(firstNonActionCard[1] + 1),
      ],
      discardPile: [firstNonActionCard[0]],
      playerHands: startingPlayerHands,
      nextPlayer: 1,
      direction: "cw",
      color: firstNonActionCard[0].color!,
      number: firstNonActionCard[0].number!,
    };
  },
  update: (state, payload, playerIndex) => {
    const move = zUnoMove.safeParse(payload);
    if (playerIndex !== state.nextPlayer) return null;
    if (move.error) return null;

    const idxOfPlayedCard = move.data[0];
    if (idxOfPlayedCard >= state.playerHands[playerIndex].length) return null;
    if (idxOfPlayedCard < -1) return null;

    // Current player is drawing a new card
    const newPlayerHands = { ...state.playerHands };

    if (idxOfPlayedCard === -1) {
      newPlayerHands[playerIndex] = [...state.drawPile.slice(0, 1), ...newPlayerHands[playerIndex]];
      return {
        drawPile: state.drawPile.slice(1),
        discardPile: state.discardPile,
        playerHands: newPlayerHands,
        nextPlayer: state.nextPlayer,
        direction: state.direction,
        color: state.color,
        number: state.number,
      };
    }

    // Player is placing a card in the discard pile
    const playedCard = state.playerHands[playerIndex][idxOfPlayedCard];
    let currentColor = state.color;
    let currentNumber = state.number;
    let currentDirection = state.direction;
    const chosenColor = move.data[1];

    let numCardsDrawn = 0;
    const numPlayers = Object.keys(state.playerHands).length;
    let assumedNextPlayer = (playerIndex + 1) % numPlayers;
    let actualNextPlayer = assumedNextPlayer;
    if (currentDirection === "ccw") {
      assumedNextPlayer = (playerIndex - 1 + numPlayers) % numPlayers;
      actualNextPlayer = assumedNextPlayer;
    }

    switch (playedCard.type) {
      case "normal":
        if (currentColor === playedCard.color || currentNumber === playedCard.number) {
          currentColor = playedCard.color!;
          currentNumber = playedCard.number!;
        } else {
          return null;
        }
        break;
      case "wild +4":
        numCardsDrawn = 4;
        currentColor = chosenColor!;
        currentNumber = null;
        newPlayerHands[assumedNextPlayer] = [
          ...state.drawPile.slice(0, numCardsDrawn),
          ...newPlayerHands[assumedNextPlayer],
        ];
        break;
      case "+2":
        if (currentColor === playedCard.color) {
          numCardsDrawn = 2;
          currentColor = playedCard.color!;
          currentNumber = null;
          newPlayerHands[assumedNextPlayer] = [
            ...state.drawPile.slice(0, numCardsDrawn),
            ...newPlayerHands[assumedNextPlayer],
          ];
        } else {
          return null;
        }
        break;
      case "wild":
        currentColor = chosenColor!;
        currentNumber = null;
        break;
      case "skip":
        if (currentColor === playedCard.color) {
          currentColor = playedCard.color!;
          currentNumber = null;
          if (currentDirection === "cw") {
            actualNextPlayer = (assumedNextPlayer + 1) % numPlayers;
          } else {
            actualNextPlayer = (assumedNextPlayer - 1 + numPlayers) % numPlayers;
          }
        } else {
          return null;
        }
        break;
      default: //reverse
        if (currentColor === playedCard.color) {
          currentColor = playedCard.color!;
          currentNumber = null;
          if (currentDirection === "cw") {
            currentDirection = "ccw";
          } else {
            currentDirection = "cw";
          }
        } else {
          return null;
        }
    }
    // Remove the played card from the player's hand
    newPlayerHands[playerIndex] = [
      ...newPlayerHands[playerIndex].slice(0, idxOfPlayedCard),
      ...newPlayerHands[playerIndex].slice(idxOfPlayedCard + 1),
    ];
    return {
      drawPile: state.drawPile.slice(numCardsDrawn),
      discardPile: [playedCard, ...state.discardPile],
      playerHands: newPlayerHands,
      nextPlayer: actualNextPlayer,
      direction: currentDirection,
      color: currentColor,
      number: currentNumber,
    };
  },
  isDone: ({ playerHands }) => Object.values(playerHands).some((hand) => hand.length === 0),
  viewAs: (state: UnoState, _playerIndex: number) => {
    const winnerEntry = Object.entries(state.playerHands).find(([_, hand]) => hand.length === 0);

    const winner = winnerEntry ? Number(winnerEntry[0]) : null;
    return {
      drawPile: state.drawPile,
      discardPile: state.discardPile,
      playerHands: state.playerHands,
      nextPlayer: state.nextPlayer,
      direction: state.direction,
      color: state.color,
      number: state.number,
      winner,
    };
  },
  tagView: (view: UnoView) => ({ type: "uno", view: view }),
  describeMove: (
    prevState: UnoState,
    newState: UnoState,
    movePayload: unknown,
    playerIndex: number,
  ) => {
    const move = zUnoMove.parse(movePayload);
    // Handle draw action
    if (move[0] === -1) {
      return ` Player ${playerIndex + 1} drew a card `;
    }
    const playedCard = prevState.playerHands[playerIndex][move[0]];
    const cardType = cardDescription(playedCard);
    if (newState.playerHands[playerIndex].length === 0) {
      return ` Player ${playerIndex + 1} played a ${cardType} card and won the game `;
    }
    return ` Player ${playerIndex + 1} played a ${cardType} card `;
  },
};

export const unoGameService = new GameService<UnoState, UnoView>(unoLogic);
