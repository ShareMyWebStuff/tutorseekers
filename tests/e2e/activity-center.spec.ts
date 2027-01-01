import { expect } from "@playwright/test";
import { Client } from "pg";
import { testDatabaseUrl } from "../db/test-url";
import {
  activityCenter,
  checkPage,
  newEmail,
  signUpParent,
  test,
  verifyAndSignIn,
} from "./helpers";

test("a parent's activity center shows their cards, and no link leaves it", async ({
  page,
}) => {
  const email = newEmail();
  await signUpParent(page, email);
  await verifyAndSignIn(page, email);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(
    "Activity Center",
  );
  await expect(main).toContainText("Account type: Parent / Guardian");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "My Profile",
    "Account Settings",
    "My Lessons",
    "My Business",
    "Other Services",
  ]);
  await checkPage(page);

  const own = page.url();
  const links = await main.getByRole("link").all();
  expect(links).toHaveLength(14);
  for (const link of links) {
    await expect(link).toHaveAttribute("href", "#");
    await link.click();
    expect(page.url()).toBe(own);
  }

  // Someone else's address leads back to your own.
  await page.goto("/member/someone-else/activity-center");
  await expect(page).toHaveURL(own);
});

test("an admin sees the changes to validate", async ({ page }) => {
  const email = newEmail();
  await signUpParent(page, email);
  const url = testDatabaseUrl();
  url.pathname = "/tutorseekers_e2e";
  const client = new Client({ connectionString: url.href });
  await client.connect();
  await client.query(`UPDATE "user" SET role = 'admin' WHERE email = $1`, [
    email,
  ]);
  await client.end();

  await verifyAndSignIn(page, email);
  await expect(page).toHaveURL(activityCenter);
  const main = page.getByRole("main");
  await expect(main).toContainText("Account type: Admin");
  await expect(
    main.getByRole("heading", { name: "Validate Changes" }),
  ).toBeVisible();
  const buttons = await main.getByRole("button", { name: /^Verify/ }).all();
  expect(buttons).toHaveLength(15);
  for (const button of buttons) await expect(button).toBeDisabled();
  await expect(main.getByRole("link", { name: "Fees" })).toBeVisible();
  await checkPage(page);
});
