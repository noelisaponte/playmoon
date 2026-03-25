import { expect, test, type Page } from "@playwright/test";

/**
 * helper interface that defines a user's credentials for logging into the app
 */
interface Credentials {
  username: string;
  password: string;
}

/**
 * creates a unique password and username for each user using random values
 * @param prefix username
 */
function makeCredentials(prefix: string): Credentials {
  const suffix = `${Math.random() * 1_0}`;
  return { username: `${prefix}-${suffix}`, password: `pwd-${suffix}` };
}

/**
 * helper function is sign up a user with a new account
 */
async function signUpUser(page: Page, user: { username: string; password: string }) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Create New Account" }).click();
  await page.getByLabel("Username").fill(user.username);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByLabel("Confirm Password").fill(user.password);
  await page.getByRole("button", { name: "Sign Up" }).click();
  await page.waitForURL("/");
}

/**
 * helper function to log a user out after completing the test
 */
async function logOutUser(page: Page) {
  await page.getByRole("button", { name: "Log Out" }).click();
  await page.waitForURL("/login");
}

/**
 * Fakes page updates for testing
 */
async function navigateInApp(page: Page, path: string) {
  await page.evaluate((nextPath) => {
    window.history.pushState({}, "", nextPath);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);
  await page.waitForURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
}

test.describe("Connections", () => {
  test("shows a follow button when visiting another player's profile", async ({ page }) => {
    const profileOwner = makeCredentials("owner");
    const viewer = makeCredentials("viewer");
    await signUpUser(page, profileOwner);
    await logOutUser(page);
    await signUpUser(page, viewer);
    await navigateInApp(page, `/profile/${profileOwner.username}`);
    await expect(
      page.getByRole("heading", { name: `Profile for ${profileOwner.username}` }),
    ).toBeVisible();
    await expect(page.getByText(`Username: ${profileOwner.username}`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Follow" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Friends" })).not.toBeVisible();
  });

  test("shows connection controls on your own profile", async ({ page }) => {
    const user = makeCredentials("user");
    await signUpUser(page, user);
    await page.getByRole("button", { name: "View Profile" }).click();
    await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Connections" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Friends" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Followers" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Following" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Follow$/ })).toHaveCount(0);
  });

  test("navigates to friends, followers, and following pages from your profile", async ({
    page,
  }) => {
    const user = makeCredentials("user");
    await signUpUser(page, user);
    await page.getByRole("button", { name: "View Profile" }).click();
    await page.getByRole("button", { name: "Friends" }).click();
    await page.waitForURL(`/profile/${user.username}/friends`);
    await expect(page.getByRole("heading", { name: "Your friends" })).toBeVisible();
    await page.goBack();
    await page.waitForURL(`/profile/${user.username}`);
    await page.getByRole("button", { name: "Followers" }).click();
    await page.waitForURL(`/profile/${user.username}/followers`);
    await expect(page.getByRole("heading", { name: "Your followers" })).toBeVisible();
    await page.goBack();
    await page.waitForURL(`/profile/${user.username}`);
    await page.getByRole("button", { name: "Following" }).click();
    await page.waitForURL(`/profile/${user.username}/following`);
    await expect(page.getByRole("heading", { name: "People you follow" })).toBeVisible();
  });

  test("adds a followed user to the owner's following page", async ({ page }) => {
    const profileOwner = makeCredentials("owner");
    const target = makeCredentials("target");
    await signUpUser(page, target);
    await logOutUser(page);
    await signUpUser(page, profileOwner);
    await navigateInApp(page, `/profile/${target.username}`);
    await page.getByRole("button", { name: "Follow" }).click();
    await expect(page.getByRole("button", { name: "Following" })).toBeVisible();
    await navigateInApp(page, `/profile/${profileOwner.username}/following`);
    await expect(page.getByRole("link", { name: target.username })).toBeVisible();
  });
});
