import { describe, expect, it } from "vitest";
import { unoLogic } from "../../src/games/uno.ts";
import {
  UNO_DECK,
  red0,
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
  greenReverse,
  redPlus2,
  greenSkip,
  yellowReverse,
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
  number: 0,
};

const drawEx1: UnoState = {
  drawPile: UNO_DECK.slice(1),
  discardPile: UNO_DECK,
  playerHands: {
    0: [red1],
    1: [red0, red1],
  },
  nextPlayer: 0,
  direction: "cw",
  color: "red",
  number: 0,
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
  number: 0,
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
  number: 1,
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
  number: 0,
};

const ex4: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [redReverse, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [],
  },
  nextPlayer: 0,
  direction: "ccw",
  color: "red",
  number: null,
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
  number: 4,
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
  number: 8,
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
  number: null,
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
  number: 2,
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
  number: null,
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
  color: "red",
  number: 0,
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
  number: null,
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
  number: 0,
};

const ex13: UnoState = {
  drawPile: UNO_DECK.slice(4),
  discardPile: [wildPlus4, ...UNO_DECK],
  playerHands: {
    0: [],
    1: [...UNO_DECK.slice(0, 4), green4],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "blue",
  number: null,
};

const ex14: UnoState = {
  drawPile: UNO_DECK,
  discardPile: UNO_DECK,
  playerHands: {
    0: [wildPlus4, red1],
    1: [green4],
  },
  nextPlayer: 0,
  direction: "ccw",
  color: "red",
  number: 0,
};

const ex15: UnoState = {
  drawPile: UNO_DECK.slice(4),
  discardPile: [wildPlus4, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [...UNO_DECK.slice(0, 4), green4],
  },
  nextPlayer: 1,
  direction: "ccw",
  color: "blue",
  number: null,
};

const ex16: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [green4, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [greenReverse],
  },
  nextPlayer: 1,
  direction: "ccw",
  color: "green",
  number: 4,
};

const ex17: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [blue2, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [redPlus2],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "blue",
  number: 2,
};

const ex18: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [yellow8, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [yellowSkip],
  },
  nextPlayer: 1,
  direction: "ccw",
  color: "yellow",
  number: 8,
};

const ex19: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [yellowSkip, yellow8, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [],
  },
  nextPlayer: 1,
  direction: "ccw",
  color: "yellow",
  number: null,
};

const ex20: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [yellow8, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [greenSkip],
  },
  nextPlayer: 1,
  direction: "ccw",
  color: "yellow",
  number: 8,
};

const ex21: UnoState = {
  drawPile: UNO_DECK,
  discardPile: [green4, ...UNO_DECK],
  playerHands: {
    0: [red1],
    1: [yellowReverse],
  },
  nextPlayer: 1,
  direction: "ccw",
  color: "green",
  number: 4,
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
  number: 0,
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
  number: 0,
  winner: 0,
};

const drawLastCardEx: UnoState = {
  drawPile: [red0],
  discardPile: UNO_DECK,
  playerHands: {
    0: [red1],
    1: [red1],
  },
  nextPlayer: 1,
  direction: "cw",
  color: "red",
  number: 0,
};

describe(`Uno's start() logic`, () => {
  it("Should always start a game with the provided number of players", () => {
    expect(Object.keys(unoLogic.start(2).playerHands).length).toStrictEqual(2);
  });
  it("Should always start a game with the correct first player", () => {
    expect(unoLogic.start(2).nextPlayer).toStrictEqual(0);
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
    expect(unoLogic.update(ex1, [0], 0)).toBeNull();
  });
  it("Should reject moves after the game is won", () => {
    expect(unoLogic.update(winEx, [0], 0)).toBeNull();
  });
  it("Should reject moves out of bounds for the number of cards in hand", () => {
    expect(unoLogic.update(ex1, [1], 1)).toBeNull();
    expect(unoLogic.update(ex1, [-2], 1)).toBeNull();
  });
  it("Should reject moves if there is an invalid player index given", () => {
    expect(unoLogic.update(ex1, [0], -1)).toBeNull();
    expect(unoLogic.update(ex1, [0], 2)).toBeNull();
  });
  it("Should reject moves if the played card does not match the current color or number", () => {
    expect(unoLogic.update(ex5, [0], 1)).toBeNull(); //normal
    expect(unoLogic.update(ex17, [0], 1)).toBeNull(); //+2
    expect(unoLogic.update(ex20, [0], 1)).toBeNull(); //skip
    expect(unoLogic.update(ex21, [0], 1)).toBeNull(); //reverse
  });
  it("Should allow card moves during gameplay and switch players based on card type", () => {
    expect(unoLogic.update(ex1, [0], 1)).toStrictEqual(ex2); // normal
    expect(unoLogic.update(ex3, [0], 1)).toStrictEqual(ex4); // reverse
    expect(unoLogic.update(ex6, [0], 1)).toStrictEqual(ex7); // skip
    expect(unoLogic.update(ex8, [0], 1)).toStrictEqual(ex9); // +2
    expect(unoLogic.update(ex10, [0, "yellow"], 0)).toStrictEqual(ex11); // wild
    expect(unoLogic.update(ex12, [0, "blue"], 0)).toStrictEqual(ex13); // wild +4
    expect(unoLogic.update(ex16, [0], 1)?.direction).toStrictEqual("cw"); // ccw -> cw reverse
    expect(unoLogic.update(ex18, [0], 1)).toStrictEqual(ex19);
  });
  it("Should allow the current player to draw a card", () => {
    expect(unoLogic.update(ex1, [-1], 1)).toStrictEqual(drawEx1);
  });
  it("Should allow the current player to draw last card in draw pile", () => {
    const newState = unoLogic.update(drawLastCardEx, [-1], 1);

    if (newState) {
      expect(newState.drawPile.length).toStrictEqual(107);
      expect(newState.discardPile.length).toStrictEqual(1);
      expect(newState.playerHands[0].length).toStrictEqual(1);
      expect(newState.playerHands[1].length).toStrictEqual(2);
      expect(newState.nextPlayer).toStrictEqual(0);
      expect(newState.color).toStrictEqual("red");
      expect(newState.direction).toStrictEqual("cw");
      expect(newState.number).toStrictEqual(0);
    }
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
    expect(unoLogic.tagView(winView)).toEqual({ type: "uno", view: winView });
  });
});

describe(`Uno's describeMove() logic`, () => {
  it("Should describe a normal card correctly", () => {
    expect(unoLogic.describeMove(ex1, ex2, [0], 1)).toEqual(
      ` Player 2 played a red 1 card and won the game `,
    );
  });
  it("Should describe a wild/wild +4 card correctly", () => {
    expect(unoLogic.describeMove(ex12, ex13, [0], 0)).toEqual(
      ` Player 1 played a wild +4 card and won the game `,
    );
  });
  it("Should describe a skip/reverse/+2 card correctly", () => {
    expect(unoLogic.describeMove(ex6, ex7, [0], 1)).toEqual(
      ` Player 2 played a yellow skip card and won the game `,
    );
  });
  it("Should describe a card correctly while the game hasn't been won", () => {
    expect(unoLogic.describeMove(ex14, ex15, [0], 0)).toEqual(` Player 1 played a wild +4 card `);
  });
  it("Should describe when a player draws a card", () => {
    expect(unoLogic.describeMove(ex1, drawEx1, [-1], 1)).toEqual(` Player 2 drew a card `);
  });
});
