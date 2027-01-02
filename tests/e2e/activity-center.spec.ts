import { expect } from "@playwright/test";
import { activityCenter, checkPage, runSql, signInAs, test } from "./helpers";

test("a parent's activity center shows their cards, and only the built pages lead anywhere", async ({
  page,
}) => {
  await signInAs(page, "parent");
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
  const built = {
    "Create / Amend Profile": /\/profile$/,
    Messages: /^\/member\/messages$/,
    "Profile Visits": /\/profile-visits$/,
    Favourites: /\/favourites$/,
    "Reset Password": /^\/member\/reset-password$/,
    "Change Email": /^\/member\/change-email$/,
    "Holidays / Illness": /\/profile\/holidays-illness$/,
  };
  for (const [name, href] of Object.entries(built)) {
    await expect(main.getByRole("link", { name })).toHaveAttribute(
      "href",
      href,
    );
  }
  for (const link of links) {
    if (Object.hasOwn(built, await link.innerText())) continue;
    await expect(link).toHaveAttribute("href", "#");
    await link.click();
    expect(page.url()).toBe(own);
  }

  // Someone else's address leads back to your own.
  await page.goto("/member/someone-else/activity-center");
  await expect(page).toHaveURL(own);
});

test("an admin sees the changes to validate", async ({ page }) => {
  const email = await signInAs(page, "admin");
  await expect(page).toHaveURL(activityCenter);
  await runSql(
    `INSERT INTO profile_title_changes (user_id, profile_title)
     SELECT id, 'Maths tutor' FROM "user" WHERE email = $1`,
    [email],
  );
  await page.reload();
  const main = page.getByRole("main");
  await expect(main).toContainText("Account type: Admin");
  await expect(
    main.getByRole("heading", { name: "Validate Changes" }),
  ).toBeVisible();
  const verify = main
    .getByRole("button", { name: /^Verify/ })
    .or(main.getByRole("link", { name: /^Verify/ }));
  await expect(verify).toHaveCount(15);
  await expect(
    main.getByRole("link", { name: /^Verify Profile titles, \d+ waiting$/ }),
  ).toHaveAttribute("href", "/admin/verify/title");
  // The other six are links whenever something is waiting.
  for (const name of [
    "Add Subject",
    "Auth Photo",
    "Profile photo versus ID",
    "Knowledge images",
    "Proof of Address",
    "Group name",
    "Knowledge courses",
    "Proof of ID",
    "References",
  ]) {
    await expect(
      main.getByRole("button", { name: `Verify ${name}` }),
    ).toBeDisabled();
  }
  await expect(main.getByRole("link", { name: "Fees" })).toBeVisible();
  await checkPage(page);
});
