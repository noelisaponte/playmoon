// import { test, expect, type BrowserContext, type Page } from "@playwright/test";

// const randId = () => Math.floor(Math.random() * 1_000_000);
// /**
//  * helper interface that defines a user's credentials for logging into the app
//  */
// interface Credentials {
//   username: string;
//   password: string;
// }

// /**
//  * creates a unique password and username for each user using random values
//  * @param prefix username
//  */
// function makeCredentials(prefix: string): Credentials {
//   const suffix = `${Math.random() * 1_0}`;
//   return { username: `${prefix}-${suffix}`, password: `pwd-${suffix}` };
// }
// async function signupUser(page: Page): Promise<string> {
//   const username = "user" + randId();
//   const password = "pwd_" + username;

//   await page.goto("/login");
//   await page.getByRole("button", { name: "Create New Account" }).click();
//   await page.getByLabel("Username").fill(username);
//   await page.getByLabel("Password", { exact: true }).fill(password);
//   await page.getByLabel("Confirm Password").fill(password);
//   await page.getByRole("button", { name: "Sign Up" }).click();
//   await page.waitForURL("/");

//   return username;
// }

// /**
//  * helper function is sign up a user with a new account
//  */
// async function signUpUser(page: Page, user: { username: string; password: string }) {
//   await page.goto("/login");
//   await page.getByRole("button", { name: "Create New Account" }).click();
//   await page.getByLabel("Username").fill(user.username);
//   await page.getByLabel("Password", { exact: true }).fill(user.password);
//   await page.getByLabel("Confirm Password").fill(user.password);
//   await page.getByRole("button", { name: "Sign Up" }).click();
//   await page.waitForURL("/");
// }

// // async function logInUser(page: Page, user: { username: string; password: string }) {
// //   await page.goto("/login");
// //   await page.getByLabel("Username").fill(user.username);
// //   await page.getByLabel("Password", { exact: true }).fill(user.password);
// //   await page.getByRole("button", { name: "Log In" }).click();
// //   await page.waitForURL("/");
// // }
// /**
//  * helper function to log a user out after completing the test
//  */
// async function logOutUser(page: Page) {
//   await page.getByRole("button", { name: "Log Out" }).click();
//   await page.waitForURL("/login");
// }

// /**
//  * Fakes page updates for testing
//  */
// async function navigateInApp(page: Page, path: string) {
//   await page.evaluate((nextPath) => {
//     window.history.pushState({}, "", nextPath);
//     window.dispatchEvent(new PopStateEvent("popstate"));
//   }, path);
//   await page.waitForURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
// }
// let userContext1: BrowserContext;
// let userContext2: BrowserContext;
// let page1: Page;
// let page2: Page;
// let username1: string;
// let username2: string;

// test.beforeEach(async ({ browser }) => {
//   userContext1 = await browser.newContext();
//   userContext2 = await browser.newContext();
//   page1 = await userContext1.newPage();
//   page2 = await userContext2.newPage();

//   username1 = await signupUser(page1);
//   username2 = await signupUser(page2);
// });

// test.afterEach(async () => {
//   await userContext1.close();
//   await userContext2.close();
// });

// test.describe("Direct Messages", () => {
//   test("can create a new conversation from the DM list", async ({ page }) => {
//     await page1.getByRole("link", { name: "Direct Messages" }).click();
//     await expect(page1.getByText("All Conversations")).toBeVisible();
//     await page1.getByRole("button", { name: "Create New Conversation" }).click();
//     await expect(page1.getByPlaceholder("Type a message...")).toBeVisible();
//   });

//   test("can add a user and send messages", async ({ page }) => {
//     const profileOwner = makeCredentials("owner");
//     const viewer = makeCredentials("viewer");
//     await signUpUser(page, profileOwner);
//     await logOutUser(page);
//     await signUpUser(page, viewer);
//     await navigateInApp(page, `/profile/${profileOwner.username}`);
//     await expect(
//       page.getByRole("heading", { name: `Profile for ${profileOwner.username}` }),
//     ).toBeVisible();
//     await page1.getByRole("link", { name: "Direct Messages" }).click();
//     await page1.getByRole("button", { name: "Create New Conversation" }).click();
//     await expect(page1.getByPlaceholder("Type a message...")).toBeVisible();
//     await page1.evaluate((name) => {
//       window.history.pushState({}, "", `/profile/${name}`);
//       window.dispatchEvent(new PopStateEvent("popstate"));
//     }, username2);
//     await expect(page1.getByRole("button", { name: "Add to Conversation" })).toBeVisible();
//     await page1.getByRole("button", { name: "Add to Conversation" }).click();
//     await page1.getByRole("button", { name: "Add" }).click();
//     await expect(page1.getByPlaceholder("Type a message...")).toBeVisible();
//     await page2.getByRole("link", { name: "Direct Messages" }).click();
//     await page2.getByText(username1).click();
//     await page1.getByPlaceholder("Type a message...").fill("Hello from user1!");
//     await page1.keyboard.press("Enter");
//     await expect(page2.getByText("Hello from user1!")).toBeVisible();
//     await page2.getByPlaceholder("Type a message...").fill("Hello back!");
//     await page2.keyboard.press("Enter");
//     await expect(page1.getByText("Hello back!")).toBeVisible();
//   });

//   test("conversation shows in the DM list after creation", async ({ page }) => {
//     await page1.getByRole("link", { name: "Direct Messages" }).click();
//     await page1.getByRole("button", { name: "Create New Conversation" }).click();
//     await expect(page1.getByPlaceholder("Type a message...")).toBeVisible();
//     await page1.getByText("←").click();
//     await expect(page1.getByRole("list")).toBeVisible();
//   });
// });
