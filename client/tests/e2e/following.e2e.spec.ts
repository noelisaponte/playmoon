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
 * helper function to sign up a user with a new account
 */
async function signUpUser(page: Page, user: { username: string; password: string }) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Create New Account" }).click();
  await page.getByLabel("Username").fill(user.username);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByLabel("Confirm Password").fill(user.password);
  await page.getByRole("button", { name: "Sign Up" }).click();
  await page.waitForURL("/addtotp");
}

async function logInUser(page: Page, user: { username: string; password: string }) {
  await page.goto("/login");
  await page.getByLabel("Username").fill(user.username);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log In" }).click();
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

/**
 * Navigate to a user's profile and wait for it to load
 */
async function navigateToProfile(page: Page, username: string) {
  await navigateInApp(page, `/profile/${username}`);
  await expect(page.locator(".vp-card")).toBeVisible({ timeout: 10000 });
}

test.describe("Connections", () => {
  test("shows a follow button when visiting another player's profile", async ({ page }) => {
    const profileOwner = makeCredentials("owner");
    const viewer = makeCredentials("viewer");
    await signUpUser(page, profileOwner);
    await logOutUser(page);
    await signUpUser(page, viewer);
    await navigateToProfile(page, profileOwner.username);
    await expect(page.locator(".vp-username")).toContainText(`@${profileOwner.username}`);
    await expect(page.getByRole("button", { name: "Follow", exact: true })).toBeVisible();
  });

  test("shows own profile page when navigating to your own profile", async ({ page }) => {
    const user = makeCredentials("user");
    await signUpUser(page, user);
    await page.getByRole("link", { name: "Profile" }).click();
    await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
    // Own profile shows UpdateProfile — no Follow button on yourself
    await expect(page.getByRole("button", { name: /^Follow$/ })).toHaveCount(0);
  });

  test("shows followers and following tabs on another user's profile", async ({ page }) => {
    const profileOwner = makeCredentials("owner");
    const viewer = makeCredentials("viewer");
    await signUpUser(page, profileOwner);
    await logOutUser(page);
    await signUpUser(page, viewer);
    await navigateToProfile(page, profileOwner.username);
    await expect(page.getByRole("button", { name: /Followers/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Following/ })).toBeVisible();
  });

  test("adds a followed user to the viewer's following tab", async ({ page }) => {
    const profileOwner = makeCredentials("owner");
    const target = makeCredentials("target");
    await signUpUser(page, target);
    await logOutUser(page);
    await signUpUser(page, profileOwner);
    await navigateToProfile(page, target.username);
    await page.getByRole("button", { name: "Follow", exact: true }).click();
    await expect(page.getByRole("button", { name: "Unfollow", exact: true })).toBeVisible();

    // Navigate to Connections page and check the Following tab
    await navigateInApp(page, "/connections");
    await page.getByRole("button", { name: "Following" }).click();
    await expect(
      page.locator(".connection-username", { hasText: `@${target.username}` }),
    ).toBeVisible({ timeout: 5000 });
  });

  test("toggles from follow to unfollow and removes the user after unfollowing", async ({
    page,
  }) => {
    const profileOwner = makeCredentials("owner");
    const target = makeCredentials("target");
    await signUpUser(page, target);
    await logOutUser(page);
    await signUpUser(page, profileOwner);
    await navigateToProfile(page, target.username);
    await page.getByRole("button", { name: "Follow", exact: true }).click();
    await expect(page.getByRole("button", { name: "Unfollow", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Unfollow", exact: true }).click();
    await expect(page.getByRole("button", { name: "Follow", exact: true })).toBeVisible();

    // Navigate to Connections page and check Following tab is empty
    await navigateInApp(page, "/connections");
    await page.getByRole("button", { name: "Following" }).click();
    await expect(
      page.locator(".connection-username", { hasText: `@${target.username}` }),
    ).toHaveCount(0);
  });

  test("blocks another user from their profile", async ({ page }) => {
    const blocker = makeCredentials("blocker");
    const target = makeCredentials("target");
    await signUpUser(page, target);
    await logOutUser(page);
    await signUpUser(page, blocker);
    await navigateToProfile(page, target.username);
    await page.getByRole("button", { name: "Block", exact: true }).click();
    await expect(page.getByRole("button", { name: "Unblock", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Follow", exact: true })).toBeDisabled();
  });

  test("toggles from block to unblock on another user's profile", async ({ page }) => {
    const blocker = makeCredentials("blocker");
    const target = makeCredentials("target");
    await signUpUser(page, target);
    await logOutUser(page);
    await signUpUser(page, blocker);
    await navigateToProfile(page, target.username);
    await page.getByRole("button", { name: "Block", exact: true }).click();
    await expect(page.getByRole("button", { name: "Unblock", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Unblock", exact: true }).click();
    await expect(page.getByRole("button", { name: "Block", exact: true })).toBeVisible();
  });

  test("disables follow when the profile owner has blocked you", async ({ page }) => {
    const blocker = makeCredentials("blocker");
    const blockedUser = makeCredentials("blocked");
    await signUpUser(page, blockedUser);
    await logOutUser(page);
    await signUpUser(page, blocker);
    await navigateToProfile(page, blockedUser.username);
    await page.getByRole("button", { name: "Block", exact: true }).click();
    await logOutUser(page);
    await logInUser(page, blockedUser);
    await navigateToProfile(page, blocker.username);
    await expect(page.getByRole("button", { name: "Follow", exact: true })).toBeDisabled();
    await expect(page.getByText("This user has blocked you.")).toBeVisible();
  });
});
