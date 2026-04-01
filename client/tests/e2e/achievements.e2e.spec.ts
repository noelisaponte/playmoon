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

test.describe("Achievements", () => {
  test("achievements page shows all achievements as not earned for a new user", async () => {
    const username = "user" + Math.floor(Math.random() * 1_000_000);
    const password = "pwd_" + username;

    await page1.goto("/login");
    await page1.getByRole("button", { name: "Create New Account" }).click();
    await page1.getByLabel("Username").fill(username);
    await page1.getByLabel("Password", { exact: true }).fill(password);
    await page1.getByLabel("Confirm Password").fill(password);
    await page1.getByRole("button", { name: "Sign Up" }).click();
    await page1.waitForURL("/addtotp");
    await page1.getByRole("link", { name: "Achievements" }).click();
    await expect(page1.getByRole("heading", { name: "Achievements" })).toBeVisible();
    await expect(page1.getByText("Play a game of nim")).toBeVisible();
    await expect(page1.getByText("Win a game of UNO")).toBeVisible();
    await expect(page1.getByText("Play a game of Guessgame")).toBeVisible();
    const notEarnedBubbles = page1.locator(".achievement-bubble.not-earned");
    const earnedBubbles = page1.locator(".achievement-bubble.earned");
    const notEarnedCount = await notEarnedBubbles.count();
    const earnedCount = await earnedBubbles.count();

    expect(notEarnedCount).toBeGreaterThan(0);
    expect(earnedCount).toBe(0);
  });

  test("nimPlay achievement is earned after making a move", async () => {
    await createAndLoadGame(page1, page2, "nim", true, false);
    await page1.getByRole("button", { name: "Take one" }).click();
    await page1.getByRole("link", { name: "Achievements" }).click();
    const nimPlayRow = page1.locator(".achievement-row", { hasText: "Play a game of nim" });
    await expect(nimPlayRow.locator(".achievement-bubble.earned")).toBeVisible();
  });

  test("nimWin and nimLose are awarded when a nim game ends", async () => {
    await createAndLoadGame(page1, page2, "nim", true, false);
    // Turn 1: player 1
    await page1.getByRole("button", { name: "Take three" }).click();
    await page2.getByRole("button", { name: "Take three" }).click();
    await page1.getByRole("button", { name: "Take three" }).click();
    await page2.getByRole("button", { name: "Take three" }).click();
    await page1.getByRole("button", { name: "Take three" }).click();
    await page2.getByRole("button", { name: "Take three" }).click();
    //last turn: player 1
    await page1.getByRole("button", { name: "Take three" }).click();
    //player 1 loses
    await page1.getByRole("link", { name: "Achievements" }).click();
    const loseRow = page1.locator(".achievement-row", { hasText: "Lose a game of nim" });
    await expect(loseRow.locator(".achievement-bubble.earned")).toBeVisible();
    //player 1 wins
    await page2.getByRole("link", { name: "Achievements" }).click();
    const winRow = page2.locator(".achievement-row", { hasText: "Win a game of nim" });
    await expect(winRow.locator(".achievement-bubble.earned")).toBeVisible();
  });
});
