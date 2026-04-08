import { test, expect, type BrowserContext, type Page } from "@playwright/test";

const randId = () => Math.floor(Math.random() * 1_000_000);

async function signupUser(page: Page): Promise<string> {
  const username = "user" + randId();
  const password = "pwd_" + username;

  await page.goto("/login");
  await page.getByRole("button", { name: "Create New Account" }).click();
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm Password").fill(password);
  await page.getByRole("button", { name: "Sign Up" }).click();
  await page.waitForURL("/addtotp");
  await page.getByRole("link", { name: "Home" }).click();

  return username;
}

/**
 * Sends a message as a DM
 */
async function sendMessage(page: Page, text: string) {
  const input = page.getByPlaceholder("Type a message…");
  await input.click();
  await input.fill(text);
  const sendBtn = page.locator(".dm-send-btn");
  await expect(sendBtn).toBeEnabled({ timeout: 5000 });
  await sendBtn.click();
}

/**
 * Navigates to a user profile page
 */
async function navigateToProfile(page: Page, username: string) {
  await page.evaluate((name) => {
    window.history.pushState({}, "", `/profile/${name}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, username);
  await expect(page.locator(".vp-card")).toBeVisible({ timeout: 10000 });
}

/**
 * Creates a DM conversation from the profile page
 */
async function createConvoFromProfile(page: Page, username: string) {
  await navigateToProfile(page, username);
  await page.getByRole("button", { name: "Message" }).click();
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByPlaceholder("Type a message…")).toBeVisible({ timeout: 15000 });
}

/**
 * Accepts and opens a DM request conversation
 */
async function acceptAndOpenConversation(page: Page) {
  await page.getByRole("link", { name: "Direct Messages" }).click();
  await expect(page.getByText("Pending")).toBeVisible({ timeout: 10000 });
  await page.getByRole("button", { name: "Accept" }).click();
  await page.waitForTimeout(1000);
  await page.getByRole("link", { name: "Direct Messages" }).click();
  await expect(page.locator(".dm-convo-item")).toBeVisible({ timeout: 10000 });
  await page.locator(".dm-convo-item").first().click();
  await expect(page.getByPlaceholder("Type a message…")).toBeVisible({ timeout: 10000 });
}

/**
 * Navigate to DMs and open the first conversation.
 * Useful when a user needs to re-enter the socket room.
 */
async function openFirstConversation(page: Page) {
  await page.getByRole("link", { name: "Direct Messages" }).click();
  await expect(page.locator(".dm-convo-item")).toBeVisible({ timeout: 10000 });
  await page.locator(".dm-convo-item").first().click();
  await expect(page.getByPlaceholder("Type a message…")).toBeVisible({ timeout: 10000 });
}

let userContext1: BrowserContext;
let userContext2: BrowserContext;
let page1: Page;
let page2: Page;
let username1: string;
let username2: string;

test.beforeEach(async ({ browser }) => {
  userContext1 = await browser.newContext();
  userContext2 = await browser.newContext();
  page1 = await userContext1.newPage();
  page2 = await userContext2.newPage();

  username1 = await signupUser(page1);
  username2 = await signupUser(page2);
});

test.afterEach(async () => {
  await userContext1.close();
  await userContext2.close();
});

test.describe("Direct Messages", () => {
  test("can start a conversation from another user's profile", async () => {
    await navigateToProfile(page1, username2);
    await page1.getByRole("button", { name: "Message" }).click();
    await page1.getByRole("button", { name: "Add" }).click();
    await expect(page1.getByPlaceholder("Type a message…")).toBeVisible({ timeout: 15000 });
  });

  test("pending request appears for non-friends", async () => {
    await createConvoFromProfile(page1, username2);

    await page2.getByRole("link", { name: "Direct Messages" }).click();
    await expect(page2.getByText("Pending")).toBeVisible({ timeout: 10000 });
    await expect(page2.getByRole("button", { name: "Accept" })).toBeVisible();
    await expect(page2.getByRole("button", { name: "Decline" })).toBeVisible();
  });

  test("can accept a pending request and send messages", async () => {
    await createConvoFromProfile(page1, username2);
    await acceptAndOpenConversation(page2);
    await openFirstConversation(page1);

    // User1 sends a message
    await sendMessage(page1, "Hello from user1!");
    await expect(page1.locator("span").filter({ hasText: "Hello from user1!" })).toBeVisible({
      timeout: 10000,
    });

    // User2 re-enters to load persisted messages
    await openFirstConversation(page2);
    await expect(page2.locator("span").filter({ hasText: "Hello from user1!" })).toBeVisible({
      timeout: 10000,
    });

    // User2 replies
    await sendMessage(page2, "Hello back from user2!");
    await expect(page2.locator("span").filter({ hasText: "Hello back from user2!" })).toBeVisible({
      timeout: 10000,
    });

    // User1 re-enters to see the reply
    await openFirstConversation(page1);
    await expect(page1.locator("span").filter({ hasText: "Hello back from user2!" })).toBeVisible({
      timeout: 10000,
    });
  });

  test("can decline a pending request", async () => {
    await createConvoFromProfile(page1, username2);

    await page2.getByRole("link", { name: "Direct Messages" }).click();
    await expect(page2.getByText("Pending")).toBeVisible({ timeout: 10000 });
    await page2.getByRole("button", { name: "Decline" }).click();

    // Navigate away and back to force list refresh
    await page2.getByRole("link", { name: "Home" }).click();
    await page2.getByRole("link", { name: "Direct Messages" }).click();
    await expect(page2.getByText("Pending")).not.toBeVisible({ timeout: 10000 });
  });

  test("friends are auto-accepted into conversations", async () => {
    // Mutual follow to become friends
    await navigateToProfile(page1, username2);
    await page1.getByRole("button", { name: "Follow", exact: true }).click();
    await expect(page1.getByRole("button", { name: "Unfollow", exact: true })).toBeVisible();

    await navigateToProfile(page2, username1);
    await page2.getByRole("button", { name: "Follow", exact: true }).click();
    await expect(page2.getByRole("button", { name: "Unfollow", exact: true })).toBeVisible();

    // User1 adds user2 — should be auto-accepted
    await page1.getByRole("button", { name: "Message" }).click();
    await page1.getByRole("button", { name: "Add" }).click();
    await expect(page1.getByPlaceholder("Type a message…")).toBeVisible({ timeout: 15000 });

    // User2 should see it under Conversations, NOT Pending
    await page2.getByRole("link", { name: "Direct Messages" }).click();
    await expect(page2.getByText("Pending")).not.toBeVisible({ timeout: 5000 });
    await expect(page2.locator(".dm-convo-title", { hasText: username1 })).toBeVisible({
      timeout: 10000,
    });
  });

  test("can leave a conversation", async () => {
    await createConvoFromProfile(page1, username2);

    await page1.getByRole("button", { name: "Leave" }).click();
    await expect(page1.getByText("No conversations yet.")).toBeVisible({ timeout: 10000 });
  });

  test("can leave a conversation from the panel and it disappears from the list", async () => {
    await createConvoFromProfile(page1, username2);

    // User2 accepts and opens
    await acceptAndOpenConversation(page2);

    // User2 leaves from inside the conversation panel
    await page2.getByRole("button", { name: "Leave" }).click();

    // Conversation should no longer appear in the list
    await expect(page2.locator(".dm-convo-item")).not.toBeVisible({ timeout: 10000 });
    await expect(page2.getByText("No conversations yet.")).toBeVisible({ timeout: 10000 });
  });

  test("does not create duplicate conversations between the same users", async () => {
    await navigateToProfile(page1, username2);
    await page1.getByRole("button", { name: "Message" }).click();
    await page1.getByRole("button", { name: "Add" }).click();
    await expect(page1.getByPlaceholder("Type a message…")).toBeVisible({ timeout: 15000 });
    const firstUrl = page1.url();

    await navigateToProfile(page1, username2);
    await page1.getByRole("button", { name: "Message" }).click();
    await page1.getByRole("button", { name: "Add" }).click();
    await expect(page1.getByPlaceholder("Type a message…")).toBeVisible({ timeout: 15000 });
    const secondUrl = page1.url();

    expect(firstUrl).toBe(secondUrl);
  });
});
