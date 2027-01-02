import { expect, type Page } from "@playwright/test";
import { checkPage, runSql, signInAs, test } from "./helpers";

/** The address of the signed-in person's public page. */
async function publicPath(page: Page) {
  await page.goto("/member/profile");
  await expect(page).toHaveURL(/\/member\/[^/]+\/profile$/);
  return `/members/${new URL(page.url()).pathname.split("/")[2]}`;
}

const idOf = `(SELECT id FROM "user" WHERE email = $1)`;

test("a tutor sees what others see, and anyone can visit", async ({
  page,
  browser,
}) => {
  const email = await signInAs(page, "tutor");
  const path = await publicPath(page);
  await runSql(
    `INSERT INTO profile_about (user_id, about_you) VALUES (${idOf}, 'Approved words')`,
    [email],
  );
  await runSql(
    `INSERT INTO profile_about_changes (user_id, about_you) VALUES (${idOf}, 'Waiting words')`,
    [email],
  );
  await page.getByRole("link", { name: "View my profile" }).click();
  await expect(page).toHaveURL(path);
  const main = page.getByRole("main");
  await expect(main).toContainText("This is how other people see your profile");
  await expect(main).toContainText("Approved words");
  await expect(main).not.toContainText("Waiting words");
  await expect(
    page.getByRole("button", { name: "Message Sam" }),
  ).toBeDisabled();
  await checkPage(page);
  await page.getByRole("link", { name: "Show next week" }).click();
  await expect(page).toHaveURL(/\?week=/);
  await page.getByRole("link", { name: "Back to My Profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(path);
  const seen = visitor.getByRole("main");
  await expect(seen).toContainText("Approved words");
  await expect(seen).toContainText("Didsbury");
  await expect(seen.getByText("DBS Verified")).toHaveCount(1);
  await expect(seen).not.toContainText("M20");
  await expect(seen).not.toContainText("Waiting words");
  await expect(seen).not.toContainText("Message Sam");
  await checkPage(visitor);

  await signInAs(visitor, "parent");
  await visitor.goto(path);
  await expect(
    visitor.getByRole("button", { name: "Message Sam" }),
  ).toBeEnabled();
  await expect(
    visitor.getByRole("button", { name: "Add Sam to favourites" }),
  ).toBeVisible();
  await checkPage(visitor);
  await visitor.context().close();
});

test("only tutors can see a parent's profile", async ({ page, browser }) => {
  const email = await signInAs(page, "parent");
  await runSql(
    `INSERT INTO profile_about (user_id, about_you) VALUES (${idOf}, 'Help with fractions')`,
    [email],
  );
  const path = await publicPath(page);
  await page.getByRole("link", { name: "Preview profile" }).click();
  await expect(page).toHaveURL(path);
  await expect(page.getByText("Help with fractions")).toBeVisible();
  await checkPage(page);

  const other = await (await browser.newContext()).newPage();
  expect((await other.goto(path))?.status()).toBe(404);
  await signInAs(other, "tutor");
  await other.goto(path);
  await expect(other.getByText("Help with fractions")).toBeVisible();
  await expect(other.getByRole("main")).not.toContainText("M20");
  await other.context().close();
  expect((await page.goto("/members/nobody"))?.status()).toBe(404);
});

test("a tutor reads the profile tips", async ({ page }) => {
  await signInAs(page, "tutor");
  await page.goto("/member/profile");
  await page.getByRole("link", { name: "See tips for each section" }).click();
  await expect(
    page.getByRole("heading", { name: "Profile Tips" }),
  ).toBeVisible();
  await expect(page.getByText("Profile strength")).toBeVisible();
  await checkPage(page);
  await page.getByRole("link", { name: "Edit subjects" }).click();
  await expect(page).toHaveURL(/\/profile\/subjects$/);
});

test("a parent reads the guide, but not the tutors' tips", async ({ page }) => {
  await signInAs(page, "parent");
  await page.goto("/member/profile");
  await page.getByRole("link", { name: "View full guidance" }).click();
  await expect(
    page.getByRole("heading", { name: /How to find the right tutor/ }),
  ).toBeVisible();
  await page.getByText("How do I book a lesson?").click();
  await expect(page.getByText(/send them a message to discuss/)).toBeVisible();
  await checkPage(page);
  await page.goto(page.url().replace("/guide", "/tips"));
  await expect(page).toHaveURL(/\/profile$/);
});
