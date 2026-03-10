import { describe, expect, it } from "vitest";
import { unoLogic } from "../../src/games/uno.ts";
import {
  UNO_DECK,
  red1,
  redReverse,
  green4,
  yellow8,
  yellowSkip,
  blue2,
  bluePlus2,
  wild,
  wildPlus4,
  type UnoState,
  type UnoView,
} from "@gamenite/shared";

const ex1: UnoState = {
  drawPile: UNO_DECK,
  discardPile: UNO_DECK,
  playerHands: {
    0: [red1],
    1: [red1],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "red",
};

const view1: UnoView = {
  drawPile: UNO_DECK,
  discardPile: UNO_DECK,
  playerHands: {
    0: [red1],
    1: [red1],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "red",
  winner: null,
};

const ex2: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [red1, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [],
  },
  nextPlayer: 0,
  direction: "cw",
  color: "red",
};

const ex3: UnoState = {
  drawPile: UNO_DECK,
  discardPile: UNO_DECK,
  playerHands: {
    0: [red1],
    1: [redReverse],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "red",
};

const ex4: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [redReverse, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [],
  },
  nextPlayer: 1,
  direction: "ccw",
  color: "red",
};

const ex5: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [green4, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [red1],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "green",
};

const ex6: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [yellow8, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [yellowSkip],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "yellow",
};

const ex7: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [yellowSkip, yellow8, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "yellow",
};

const ex8: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [blue2, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [bluePlus2],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "blue",
};

const ex9: UnoState = {
  drawPile: UNO_DECK.slice(2),
  discardPile: [bluePlus2, blue2, ...UNO_DECK],
  playerHands: {
    0: [...UNO_DECK.slice(0, 2), red1],
    1: [],
  },
  nextPlayer: 0,
  direction: "cw",
  color: "blue",
};

const ex10: UnoState = {
  drawPile: UNO_DECK,
  discardPile: UNO_DECK,
  playerHands: {
    0: [wild],
    1: [blue2],
  },
  nextPlayer: 0,
  direction: "cw",
  color: "blue",
};

const ex11: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [wild, ...UNO_DECK],
  playerHands: {
    0: [],
    1: [blue2],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "yellow",
};

const ex12: UnoState = {
  drawPile: UNO_DECK,
  discardPile: UNO_DECK,
  playerHands: {
    0: [wildPlus4],
    1: [green4],
  },
  nextPlayer: 0,
  direction: "cw",
  color: "red",
};

const ex13: UnoState = {
  drawPile: UNO_DECK.slice(4),
  discardPile: [wildPlus4, ...UNO_DECK],
  playerHands: {
    0: [],
    1: [...UNO_DECK.slice(0, 4), green4],
  },
  nextPlayer: 0,
  direction: "cw",
  color: "blue",
};

const winEx: UnoState = {
  drawPile: UNO_DECK,
  discardPile: UNO_DECK,
  playerHands: {
    0: [],
    1: [red1],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "red",
};

const winView: UnoView = {
  drawPile: UNO_DECK,
  discardPile: UNO_DECK,
  playerHands: {
    0: [],
    1: [red1],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "red",
  winner: null,
};

describe(`Uno's start() logic`, () => {
  it("Should always start a game with the provided number of players", () => {
    expect(Object.keys(unoLogic.start(2).playerHands).length).toStrictEqual(2);
  });
  it("Should always start a game with the correct first player", () => {
    expect(unoLogic.start(2).nextPlayer).toStrictEqual(1);
  });
  it("Should always start a game with right amount of cards in the discard and draw piles", () => {
    expect(unoLogic.start(2).drawPile.length).toStrictEqual(93);
    expect(unoLogic.start(2).discardPile.length).toStrictEqual(1);
  });
  it("Should always start a game with 7 cards in each player hand", () => {
    expect(unoLogic.start(3).playerHands[0].length).toStrictEqual(7);
    expect(unoLogic.start(3).playerHands[1].length).toStrictEqual(7);
    expect(unoLogic.start(3).playerHands[2].length).toStrictEqual(7);
  });
});

describe(`Uno's update() logic`, () => {
  it("Should reject moves if a player tries to make a move out of turn", () => {
    expect(unoLogic.update(ex1, 2, 0)).toBeNull();
  });
  it("Should reject moves after the game is won", () => {
    expect(unoLogic.update(winEx, 3, 0)).toBeNull();
  });
  it("Should reject moves out of bounds for the number of cards in hand", () => {
    expect(unoLogic.update(ex1, 1, 1)).toBeNull();
    expect(unoLogic.update(ex1, -1, 1)).toBeNull();
  });
  it("Should reject moves if there is an invalid player index given", () => {
    expect(unoLogic.update(ex1, 0, -1)).toBeNull();
    expect(unoLogic.update(ex1, 0, 2)).toBeNull();
  });
  it("Should reject moves if the played card does not match the current color or number", () => {
    expect(unoLogic.update(ex5, 0, 1)).toBeNull();
  });
  it("Should allow moves during gameplay and switch players based on card type", () => {
    expect(unoLogic.update(ex1, 0, 1)).toStrictEqual(ex2); // normal
    expect(unoLogic.update(ex3, 0, 1)).toStrictEqual(ex4); // reverse
    expect(unoLogic.update(ex6, 0, 1)).toStrictEqual(ex7); // skip
    expect(unoLogic.update(ex8, 0, 1)).toStrictEqual(ex9); // +2
    expect(unoLogic.update(ex10, 0, 1)).toStrictEqual(ex11); // wild
    expect(unoLogic.update(ex12, 0, 1)).toStrictEqual(ex13); // wild +4
  });
});

describe(`Uno's isDone() logic`, () => {
  it("Should say that a game with a winning player is done", () => {
    expect(unoLogic.isDone(winEx)).toStrictEqual(true);
  });
});

describe(`TicTacToe's viewAs() logic`, () => {
  it("Should view the winning player and hands after the game is won", () => {
    expect(unoLogic.viewAs(winEx, 1)).toStrictEqual(winView);
  });
  it("Should view the winning player and hands after the game is won", () => {
    expect(unoLogic.viewAs(winEx, 0)).toStrictEqual(winView);
  });
  it("Should view the given player hand during the game", () => {
    expect(unoLogic.viewAs(ex1, 1)).toStrictEqual(view1);
  });
});

describe(`Uno's tagView() logic`, () => {
  it("Should appropriately tag the view", () => {
    expect(unoLogic.tagView(winView)).toStrictEqual({ type: "uno", winView });
  });
});
