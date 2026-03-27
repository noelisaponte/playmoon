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
  await page.waitForURL("/");

  return username;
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
  test("can create a new conversation from the DM list", async () => {
    await page1.getByRole("link", { name: "Direct Messages" }).click();
    await expect(page1.getByText("All Conversations")).toBeVisible();
    await page1.getByRole("button", { name: "Create New Conversation" }).click();
    await expect(page1.getByPlaceholder("Type a message...")).toBeVisible();
  });

  test("can add a user and send messages", async () => {
    await page1.getByRole("link", { name: "Direct Messages" }).click();
    await page1.getByRole("button", { name: "Create New Conversation" }).click();
    await expect(page1.getByPlaceholder("Type a message...")).toBeVisible();
    await page1.evaluate((name) => {
      window.history.pushState({}, "", `/profile/${name}`);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, username2);
    await expect(page1.getByRole("button", { name: "Add to Conversation" })).toBeVisible();
    await page1.getByRole("button", { name: "Add to Conversation" }).click();
    await page1.getByRole("button", { name: "Add" }).click();
    await expect(page1.getByPlaceholder("Type a message...")).toBeVisible();
    await page2.getByRole("link", { name: "Direct Messages" }).click();
    await page2.getByText(username1).click();
    await page1.getByPlaceholder("Type a message...").fill("Hello from user1!");
    await page1.keyboard.press("Enter");
    await expect(page2.getByText("Hello from user1!")).toBeVisible();
    await page2.getByPlaceholder("Type a message...").fill("Hello back!");
    await page2.keyboard.press("Enter");
    await expect(page1.getByText("Hello back!")).toBeVisible();
  });

  test("conversation shows in the DM list after creation", async () => {
    await page1.getByRole("link", { name: "Direct Messages" }).click();
    await page1.getByRole("button", { name: "Create New Conversation" }).click();
    await expect(page1.getByPlaceholder("Type a message...")).toBeVisible();
    await page1.getByText("←").click();
    await expect(page1.getByRole("list")).toBeVisible();
  });
});
