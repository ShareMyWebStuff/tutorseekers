import { expect, type Page } from "@playwright/test";
import { codeFor } from "../fake-google.mjs";
import {
  activityCenter,
  checkPage,
  choose,
  newEmail,
  openHeaderMenu,
  test,
} from "./helpers";

/** Google's own page: chooses this account, or cancels if there is none. */
async function googleAnswers(page: Page, email?: string) {
  await page.route("https://accounts.google.com/**", async (route) => {
    const asked = new URL(route.request().url()).searchParams;
    const answer = new URL(asked.get("redirect_uri")!);
    answer.searchParams.set("state", asked.get("state")!);
    if (email) {
      const claims = {
        sub: email,
        email,
        given_name: "Alex",
        family_name: "Example",
      };
      answer.searchParams.set(
        "code",
        codeFor(claims, asked.get("code_challenge")),
      );
    } else answer.searchParams.set("error", "access_denied");
    await route.fulfill({
      contentType: "text/html",
      body: `<script>location.replace(${JSON.stringify(answer.href)})</script>`,
    });
  });
}

const next = (page: Page) =>
  page.getByRole("button", { name: "Continue", exact: true }).click();

/** From the name step to the last one. */
async function fillIn(page: Page) {
  await next(page);
  await page.getByLabel("Postcode").fill("M20 2RN");
  await page.getByRole("button", { name: "Find my town" }).click();
  await choose(page, "Town", "Didsbury");
  await next(page);
  for (const box of await page.getByRole("checkbox").all()) await box.click();
  await next(page);
}

test("someone new signs in with Google, signs up, and can return", async ({
  page,
}) => {
  const email = newEmail();
  await googleAnswers(page, email);
  await page.goto("/sign-in?next=/places");
  await page.getByRole("button", { name: "Continue with Google" }).click();

  await expect(page).toHaveURL("/sign-up?google=register");
  await expect(
    page.getByText("No TutorSeekers account was found"),
  ).toBeVisible();
  await checkPage(page);
  await page.getByText("Student", { exact: true }).click();
  await next(page);
  await expect(page.getByLabel("Preferred Name")).toHaveValue("Alex");
  await fillIn(page);
  await expect(page.getByText(`Google account: ${email}`)).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toBeHidden();
  await checkPage(page);
  await page.getByRole("button", { name: "Finish with Google" }).click();
  await expect(page).toHaveURL("/places");

  await openHeaderMenu(page);
  await page.getByRole("button", { name: "Sign Out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page).toHaveURL(activityCenter);
});

test("someone signs up with Google after changing their mind once", async ({
  page,
}) => {
  const create = page.getByRole("button", {
    name: "Create account with Google",
  });
  await googleAnswers(page);
  await page.goto("/sign-up?type=parent");
  await next(page);
  await page.getByLabel("Preferred Name").fill("Sam");
  await fillIn(page);
  await create.click();

  // Cancelling keeps the form, and the steps behind it.
  await expect(page).toHaveURL("/sign-up?google=cancelled");
  await expect(page.getByText("Google sign in was cancelled")).toBeVisible();
  await expect(create).toBeVisible();
  await checkPage(page);
  const stored = await page.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }]),
  );
  expect(stored).not.toContain("M20");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(
    page.getByRole("heading", { name: "Account checks" }),
  ).toBeFocused();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await next(page);

  await page.unrouteAll();
  await googleAnswers(page, newEmail());
  await create.click();
  await expect(page).toHaveURL(activityCenter);
  // There is no password to reset, and the address is Google's.
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "Settings" })).toBeVisible();
  for (const name of ["Reset Password", "Change Email"]) {
    await expect(main.getByRole("link", { name })).toHaveCount(0);
  }
  await page.goto("/member/reset-password");
  await expect(main).toContainText("there is no password to reset");
  await expect(main.getByRole("button")).toHaveCount(0);
  await checkPage(page);
  await page.goto("/member/change-email");
  await expect(page).toHaveURL(activityCenter);
  await page.goto("/dashboard");
  await expect(page.locator("dl")).toContainText("Didsbury, Manchester");
});

test("the sign-in page explains a problem with Google", async ({ page }) => {
  await googleAnswers(page);
  await page.goto("/sign-in?next=/places");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page).toHaveURL("/sign-in?google=cancelled&next=/places");
  await expect(page.getByText("Google sign in was cancelled")).toBeVisible();
  await checkPage(page);

  await page.goto("/sign-up?google=register");
  await expect(page.getByText("Google verification expired")).toBeVisible();
  await checkPage(page);
});
