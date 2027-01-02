import { expect } from "@playwright/test";
import {
  activityCenter,
  checkPage,
  choose,
  emailLink,
  newEmail,
  signIn,
  signInAs,
  test,
} from "./helpers";

test("someone resets their password from their account settings", async ({
  page,
}) => {
  const email = await signInAs(page, "parent");
  const main = page.getByRole("main");
  await main.getByRole("link", { name: "Reset Password" }).click();
  const current = page.getByLabel("Current email");
  await expect(current).toHaveValue(email);
  await expect(current).not.toBeEditable();
  await main.getByRole("button", { name: "Send password reset link" }).click();
  await expect(main.getByRole("status")).toContainText(email);
  await checkPage(page);

  await page.goto(await emailLink(email, "Your TutorSeekers password reset"));
  await page.getByLabel("New password", { exact: true }).fill("a new password");
  await page.getByLabel("Repeat new password").fill("a new password");
  await page.getByRole("button", { name: "Change my password" }).click();
  await expect(main.getByRole("status")).toContainText("has been changed");

  // They were signed out.
  await page.goto("/member/reset-password");
  await expect(page).toHaveURL("/sign-in?next=/member/reset-password");
  await signIn(page, email, "a new password");
  await expect(page).toHaveURL("/member/reset-password");
});

test("someone changes their email after confirming from both addresses", async ({
  page,
}) => {
  const email = await signInAs(page, "parent");
  const main = page.getByRole("main");
  await main.getByRole("link", { name: "Change Email" }).click();
  await expect(main).toContainText(email);
  const field = page.getByLabel("New email address");
  const change = main.getByRole("button", { name: "Change email" });
  await field.fill(email);
  await change.click();
  await expect(field).toHaveAccessibleDescription(
    "This is already your email address",
  );
  await checkPage(page);

  const next = newEmail();
  await field.fill(next);
  await change.click();
  await expect(main.getByRole("status")).toContainText(next);
  await expect(field).toHaveValue("");
  expect(page.url()).not.toContain(next);

  await page.goto(
    await emailLink(email, "Confirm your TutorSeekers email change"),
  );
  await page.goto("/member/change-email");
  await expect(main).toContainText(email);
  await page.goto(await emailLink(next, "Please verify"));
  await main.getByRole("link", { name: "Go to Change Email" }).click();
  await expect(main).toContainText(next);
  await expect(main).not.toContainText(email);
});

test("a tutor changes their personal info", async ({ page }) => {
  await signInAs(page, "tutor");
  const main = page.getByRole("main");
  await main.getByRole("link", { name: "Personal Info" }).click();
  const save = main.getByRole("button", { name: "Save Personal Info" });
  await expect(save).toBeDisabled();
  await expect(page.getByLabel("Preferred Name")).toHaveValue("Sam");
  await expect(page.getByLabel("Postcode")).toHaveValue("M20 2RN");
  await expect(page.getByLabel("Town")).toHaveValue("Didsbury");

  await page.getByLabel("Preferred Name").fill("Sammy");
  await save.click();
  await expect(page.getByLabel("First Name")).toHaveAccessibleDescription(
    "Firstname must be between 1 and 50 characters.",
  );
  await expect(
    page.getByRole("combobox", { name: "Title" }),
  ).toHaveAccessibleDescription("Title is required for tutors.");
  await checkPage(page);

  await choose(page, "Title", "Dr");
  await page.getByLabel("First Name").fill("Samira");
  await page.getByLabel("Last Name").fill("Example");
  await page.getByLabel("Mobile").fill("07700 900123");
  await page.getByLabel("Address Line 1").fill("1 Test Street");
  await page.getByRole("button", { name: "Find my town" }).click();
  await choose(page, "Town", "Stockport");
  await expect(page.getByLabel("County")).toHaveValue("Stockport");
  await save.click();
  await expect(main.getByRole("status")).toHaveText("Personal info saved.");
  await expect(save).toBeDisabled();
  await checkPage(page);

  await page.reload();
  await expect(page.getByRole("combobox", { name: "Title" })).toHaveText("Dr");
  await expect(page.getByLabel("First Name")).toHaveValue("Samira");
  await expect(page.getByLabel("Mobile")).toHaveValue("07700 900123");
  await expect(page.getByLabel("Town")).toHaveValue("Stockport");

  // Leaving with changes asks first, and can save them.
  const back = page.getByRole("button", { name: "Back to Activity Center" });
  await page.getByLabel("Last Name").fill("Changed");
  await back.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("You have unsaved changes");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(activityCenter);
  await main.getByRole("link", { name: "Personal Info" }).click();
  await expect(page.getByLabel("Last Name")).toHaveValue("Changed");

  // Someone else's address leads back to your own.
  const own = page.url();
  await page.goto("/member/someone-else/personal-info");
  await expect(page).toHaveURL(own);
});

test("only tutors have personal info", async ({ page }) => {
  await signInAs(page, "parent");
  const own = page.url();
  await expect(
    page.getByRole("main").getByRole("link", { name: "Personal Info" }),
  ).toHaveCount(0);
  await page.goto(own.replace("activity-center", "personal-info"));
  await expect(page).toHaveURL(own);
});
