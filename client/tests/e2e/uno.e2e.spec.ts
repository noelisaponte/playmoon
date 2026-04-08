import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { createAndLoadGame } from "./testUtils.ts";

let userContext1: BrowserContext;
let userContext2: BrowserContext;
let page1: Page;
let page2: Page;

test.beforeEach(async ({ browser }) => {
  userContext1 = await browser.newContext();
  userContext2 = await browser.newContext();
  page1 = await userContext1.newPage();
  page2 = await userContext2.newPage();
});

test.afterEach(async () => {
  await userContext1.close();
  await userContext2.close();
});

test.describe("The game selection infrastructure", () => {
  test("should support creating a new Uno game and having a second user join it", async () => {
    await createAndLoadGame(page1, page2, "uno", false, true);
  });
});

test.describe("The game of Uno", () => {
  let username1: string;

  test.beforeEach(async () => {
    // doAssess=true adds waits that ensure both pages have moved past the
    // "waiting for game to begin" state before returning, so the game board
    // is guaranteed to be rendered when each test starts.
    username1 = await createAndLoadGame(page1, page2, "uno", false, true);
  });

  test("should start each other player with 7 cards", async () => {
    // All 3 other players should display 7 cards at the start of the game
    await expect(page1.getByText("Cards: 7")).toHaveCount(3);
    await expect(page2.getByText("Cards: 7")).toHaveCount(3);
  });

  test("should display player numbers to both players", async () => {
    await expect(
      page1.locator(".gameRoster-player").filter({ hasText: "#1" }).filter({ hasText: "you" }),
    ).toBeVisible();
    await expect(
      page2.locator(".gameRoster-player").filter({ hasText: "#2" }).filter({ hasText: "you" }),
    ).toBeVisible();
  });

  test("should give the first turn to player 1 with a valid color", async () => {
    // The server starts with nextPlayer=0, so player 1 (page1) goes first.
    // The turn indicator on page1 shows "Your turn! Current color: <color>".
    await expect(page1.getByText(/Your turn! Current color: (red|green|blue|yellow)/)).toBeVisible({
      timeout: 5000,
    });
  });

  test("should show player 1's name in player 2's turn indicator at game start", async () => {
    // While it's player 1's turn, player 2 should see "<username1>'s turn"
    await expect(page1.getByText(/Your turn! Current color:/)).toBeVisible({ timeout: 5000 });
    await expect(page2.getByText(new RegExp(`${username1}'s turn`))).toBeVisible();
  });

  test("should pass the turn to player 2 after player 1 draws a card", async () => {
    await expect(page1.getByText(/Your turn! Current color:/)).toBeVisible({ timeout: 5000 });

    // Player 1 draws a card by clicking the draw pile (the black "uno" card with .unoFont)
    await page1.locator(".unoFont").click();

    // After drawing, the turn advances to player 2 (index 1)
    await expect(page2.getByText(/Your turn! Current color:/)).toBeVisible({ timeout: 5000 });
    await expect(page1.getByText(/Your turn! Current color:/)).not.toBeVisible();
  });

  test("should return the turn to a human player after the AI players complete their turns", async () => {
    // Player 1 draws → player 2 draws → AI players (indices 2 and 3) play automatically
    // → turn cycles back to a human player (player 1 or 2, depending on action cards)
    await expect(page1.getByText(/Your turn! Current color:/)).toBeVisible({ timeout: 5000 });

    await page1.locator(".unoFont").click();

    await expect(page2.getByText(/Your turn! Current color:/)).toBeVisible({ timeout: 5000 });

    await page2.locator(".unoFont").click();

    // AI players act immediately; allow extra time for both AI turns to complete.
    // The turn may return to player 1 or player 2 depending on action cards played by the bots.
    await Promise.any([
      page1.getByText(/Your turn! Current color:/).waitFor({ timeout: 10000 }),
      page2.getByText(/Your turn! Current color:/).waitFor({ timeout: 10000 }),
    ]);
  });

  test("should show a color selector when a wild card is played", async () => {
    // Find the first wild card in player 1's hand (black background, contains a wild indicator).
    // Wild cards are rendered with backgroundColor "black" in the UnoCard component.
    // We look for a .unoCard with black background that is clickable (player 1 has the turn).
    await expect(page1.getByText(/Your turn! Current color:/)).toBeVisible({ timeout: 5000 });

    // Locate wild cards in the hand: they have background-color black and are in the hand section.
    // The hand section is the last group of .card elements on the page.
    const wildCard = page1.locator(".card .unoCard").filter({
      has: page1.locator('[style*="background-color: black"], [style*="backgroundColor: black"]'),
    });

    const wildCount = await wildCard.count();
    if (wildCount === 0) {
      // Player 1 has no wild cards in this shuffle — skip the interaction
      test.skip();
      return;
    }

    await wildCard.first().click();

    // Color selector dialog should appear
    await expect(page1.getByText("Select a color:")).toBeVisible();
    await expect(page1.getByRole("button", { name: "red" })).toBeVisible();
    await expect(page1.getByRole("button", { name: "green" })).toBeVisible();
    await expect(page1.getByRole("button", { name: "blue" })).toBeVisible();
    await expect(page1.getByRole("button", { name: "yellow" })).toBeVisible();
  });

  test("should close the color selector when Cancel is clicked", async () => {
    await expect(page1.getByText(/Your turn! Current color:/)).toBeVisible({ timeout: 5000 });

    const wildCard = page1.locator(".card .unoCard").filter({
      has: page1.locator('[style*="background-color: black"], [style*="backgroundColor: black"]'),
    });

    const wildCount = await wildCard.count();
    if (wildCount === 0) {
      test.skip();
      return;
    }

    await wildCard.first().click();
    await expect(page1.getByText("Select a color:")).toBeVisible();

    await page1.getByRole("button", { name: "Cancel" }).click();

    await expect(page1.getByText("Select a color:")).not.toBeVisible();
    // It should still be player 1's turn after cancelling
    await expect(page1.getByText(/Your turn! Current color:/)).toBeVisible();
  });
});
