import { describe, expect, it } from "vitest";
import { makeMove } from "../../src/services/unoAI.service.ts";
import type { UnoCard, UnoState } from "@gamenite/shared";

/** Build a minimal UnoState with the given hand for player 0. */
function makeState(hand: UnoCard[], color: UnoState["color"], number: number | null = null): UnoState {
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

describe("makeMove", () => {
  // ── Priority 1: +2 ──────────────────────────────────────────────────────

  it("plays a +2 matching the current color", () => {
    const hand: UnoCard[] = [{ type: "+2", color: "red" }];
    expect(makeMove(makeState(hand, "red"), 0)).toEqual([0]);
  });

  it("does not play a +2 of a different color", () => {
    // +2 blue is not playable on red; should fall through and draw
    const hand: UnoCard[] = [{ type: "+2", color: "blue" }];
    expect(makeMove(makeState(hand, "red"), 0)).toEqual([-1]);
  });

  // ── Priority 2: Skip ────────────────────────────────────────────────────

  it("plays a Skip matching the current color when no +2 available", () => {
    const hand: UnoCard[] = [
      { type: "+2", color: "blue" },
      { type: "skip", color: "red" },
    ];
    expect(makeMove(makeState(hand, "red"), 0)).toEqual([1]);
  });

  // ── Priority 3: Reverse ─────────────────────────────────────────────────

  it("plays a Reverse matching the current color when no +2 or Skip available", () => {
    const hand: UnoCard[] = [
      { type: "+2", color: "blue" },
      { type: "skip", color: "blue" },
      { type: "reverse", color: "red" },
    ];
    expect(makeMove(makeState(hand, "red"), 0)).toEqual([2]);
  });

  // ── Priority 4: Color match ─────────────────────────────────────────────

  it("plays a color-matching card when no action cards of current color are available", () => {
    const hand: UnoCard[] = [
      { type: "normal", color: "blue", number: 3 },
      { type: "normal", color: "red", number: 7 },
    ];
    expect(makeMove(makeState(hand, "red", 5), 0)).toEqual([1]);
  });

  // ── Priority 5: Number match ────────────────────────────────────────────

  it("plays a number-matching card when no color match is available", () => {
    const hand: UnoCard[] = [
      { type: "normal", color: "blue", number: 5 },
    ];
    // state color is red — no color match, but number 5 matches
    expect(makeMove(makeState(hand, "red", 5), 0)).toEqual([0]);
  });

  it("does not play a number card when the number does not match", () => {
    const hand: UnoCard[] = [{ type: "normal", color: "blue", number: 3 }];
    expect(makeMove(makeState(hand, "red", 5), 0)).toEqual([-1]);
  });

  // ── Priority 6: Wild +4 ─────────────────────────────────────────────────

  it("plays a Wild +4 when nothing else is playable", () => {
    const hand: UnoCard[] = [
      { type: "normal", color: "blue", number: 3 },
      { type: "wild +4" },
    ];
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

  // ── Priority 7: Wild ────────────────────────────────────────────────────

  it("plays a Wild when nothing else is playable and no Wild +4 in hand", () => {
    const hand: UnoCard[] = [
      { type: "normal", color: "blue", number: 3 },
      { type: "wild" },
    ];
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

  // ── Priority 8: Draw ────────────────────────────────────────────────────

  it("draws when no card can be played", () => {
    const hand: UnoCard[] = [{ type: "normal", color: "blue", number: 3 }];
    expect(makeMove(makeState(hand, "red", 9), 0)).toEqual([-1]);
  });

  it("draws when hand is empty", () => {
    expect(makeMove(makeState([], "red", 5), 0)).toEqual([-1]);
  });

  // ── mostCommonColor tie-break ───────────────────────────────────────────

  it("defaults to red when all colors are equally represented in a wild play", () => {
    // hand has only wilds — all color counts are 0, red wins the tie
    const hand: UnoCard[] = [{ type: "wild" }];
    expect(makeMove(makeState(hand, "blue", 9), 0)).toEqual([0, "red"]);
  });
});
