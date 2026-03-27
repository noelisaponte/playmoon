import { describe, expect, it } from "vitest";
import { makeMove } from "../../src/services/unoAI.service.ts";
import type { UnoCard, UnoState } from "@gamenite/shared";

// a factory to make a state
function makeState(
  hand: UnoCard[],
  color: UnoState["color"],
  number: number | null = null,
): UnoState {
  return {
    drawPile: [],
    discardPile: [],
    playerHands: { 0: hand },
    nextPlayer: 0,
    direction: "cw",
    color,
    number,
  };
}

describe("makeMove()", () => {
  // priority 1: +2
  it("plays a +2 matching the current color", () => {
    const hand: UnoCard[] = [{ type: "+2", color: "red" }];
    expect(makeMove(makeState(hand, "red"), 0)).toEqual([0]);
  });

  it("does not play a +2 of a different color", () => {
    // +2 blue is not playable on red, should fall through and draw
    const hand: UnoCard[] = [{ type: "+2", color: "blue" }];
    expect(makeMove(makeState(hand, "red"), 0)).toEqual([-1]);
  });

  // priority 2: skip
  it("plays a skip matching the current color when no +2 available", () => {
    const hand: UnoCard[] = [
      { type: "+2", color: "blue" },
      { type: "skip", color: "red" },
    ];
    expect(makeMove(makeState(hand, "red"), 0)).toEqual([1]);
  });

  // priority 3: reverse
  it("plays a reverse matching the current color when no +2 or skip available to play", () => {
    const hand: UnoCard[] = [
      { type: "+2", color: "blue" },
      { type: "skip", color: "blue" },
      { type: "reverse", color: "red" },
    ];
    expect(makeMove(makeState(hand, "red"), 0)).toEqual([2]);
  });

  // priority 4: match color
  it("plays a matching color card when no action cards of current color are available", () => {
    const hand: UnoCard[] = [
      { type: "+2", color: "blue" },
      { type: "normal", color: "blue", number: 3 },
      { type: "normal", color: "red", number: 7 },
    ];
    expect(makeMove(makeState(hand, "red", 5), 0)).toEqual([1]);
  });

  // priority 5: Number match
  it("plays a matching number card when no color match is available", () => {
    const hand: UnoCard[] = [{ type: "normal", color: "blue", number: 5 }];
    // state color is red so no color match, but number 5 matches
    expect(makeMove(makeState(hand, "red", 5), 0)).toEqual([0]);
  });

  it("does not play a number card when the number does not match -> draws", () => {
    const hand: UnoCard[] = [{ type: "normal", color: "blue", number: 3 }];
    expect(makeMove(makeState(hand, "red", 5), 0)).toEqual([-1]);
  });

  // priority 6: wild +4
  it("plays a wild +4 when nothing else is playable", () => {
    const hand: UnoCard[] = [{ type: "normal", color: "blue", number: 3 }, { type: "wild +4" }];
    expect(makeMove(makeState(hand, "red", 9), 0)).toEqual([1, "blue"]);
  });

  it("chooses the most common color when playing a Wild +4", () => {
    const hand: UnoCard[] = [
      { type: "normal", color: "green", number: 1 },
      { type: "normal", color: "green", number: 2 },
      { type: "normal", color: "blue", number: 1 },
      { type: "wild +4" },
    ];
    // green appears twice, blue once — should pick green
    expect(makeMove(makeState(hand, "red", 9), 0)).toEqual([3, "green"]);
  });

  // priority 7: wild
  it("plays a wild when nothing else is playable and no wild +4 in hand", () => {
    const hand: UnoCard[] = [{ type: "normal", color: "blue", number: 3 }, { type: "wild" }];
    expect(makeMove(makeState(hand, "red", 9), 0)).toEqual([1, "blue"]);
  });

  it("chooses the most common color when playing a Wild", () => {
    const hand: UnoCard[] = [
      { type: "normal", color: "yellow", number: 1 },
      { type: "normal", color: "yellow", number: 2 },
      { type: "normal", color: "blue", number: 3 },
      { type: "wild" },
    ];
    expect(makeMove(makeState(hand, "red", 9), 0)).toEqual([3, "yellow"]);
  });

  // priority 8: draw
  it("draws when no card can be played", () => {
    const hand: UnoCard[] = [{ type: "normal", color: "blue", number: 3 }];
    expect(makeMove(makeState(hand, "red", 9), 0)).toEqual([-1]);
  });

  it("draws when hand is empty", () => {
    expect(makeMove(makeState([], "red", 5), 0)).toEqual([-1]);
  });

  // mostCommonColor tie-break
  it("defaults to red when all colors are equally represented in a wild play", () => {
    // hand has only wilds — all color counts are 0, red wins the tie
    const hand: UnoCard[] = [{ type: "wild" }];
    expect(makeMove(makeState(hand, "blue", 9), 0)).toEqual([0, "red"]);
  });

  it("red if there are more reds than any other color", () => {
    const hand: UnoCard[] = [
      { type: "normal", color: "red", number: 1 },
      { type: "normal", color: "red", number: 2 },
      { type: "normal", color: "blue", number: 3 },
      { type: "normal", color: "green", number: 4 },
      { type: "wild" },
    ];
    expect(makeMove(makeState(hand, "yellow", 9), 0)).toEqual([4, "red"]);
  });
});
