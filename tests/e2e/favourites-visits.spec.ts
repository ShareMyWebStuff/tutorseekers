import { expect, type Page } from "@playwright/test";
import { checkPage, runSql, signInAs, test } from "./helpers";

const idOf = (page: Page) => new URL(page.url()).pathname.split("/")[2];
const idByEmail = `(SELECT id FROM "user" WHERE email = $1)`;

/** Opens a page from the activity center. */
async function open(page: Page, name: string) {
  await page.goto("/member");
  await page.getByRole("main").getByRole("link", { name, exact: true }).click();
}

const visitedLongAgo = (tutorId: string) =>
  runSql(
    `UPDATE profile_visits SET visited_at = now() - interval '3 days' WHERE tutor_id = $1`,
    [tutorId],
  );

test("a parent looks at a tutor and saves them, and the tutor sees both", async ({
  page,
  browser,
}) => {
  test.slow();
  await signInAs(page, "tutor");
  const tutorId = idOf(page);
  await open(page, "Favourites");
  await expect(page.getByText("any favourites yet")).toBeVisible();
  await checkPage(page);
  await open(page, "Profile Visits");
  await expect(page.getByText("Nobody has viewed your profile")).toBeVisible();
  await checkPage(page);

  const family = await (await browser.newContext()).newPage();
  const email = await signInAs(family, "parent");
  await runSql(
    `UPDATE profiles SET preferred_name = 'Pat' WHERE user_id = ${idByEmail}`,
    [email],
  );
  await open(family, "Favourites");
  await expect(family.getByText("No favourites yet")).toBeVisible();
  await checkPage(family);
  await open(family, "Profile Visits");
  await expect(
    family.getByText("You have not viewed any tutor profiles"),
  ).toBeVisible();
  await checkPage(family);

  // The visit is saved just after the page is sent.
  await family.goto(`/members/${tutorId}`);
  await family.getByRole("button", { name: "Add Sam to favourites" }).click();
  await expect(
    family.getByRole("button", { name: "Remove Sam from favourites" }),
  ).toBeEnabled();
  await checkPage(family);

  // Listing a tutor must not count as looking at them again.
  await visitedLongAgo(tutorId);
  await open(family, "Profile Visits");
  await expect(
    family.getByRole("heading", { name: "My Tutors" }),
  ).toBeVisible();
  const view = family.getByRole("link", { name: "View profile of Sam" });
  await view.hover();
  await family.waitForLoadState("networkidle");
  await family.reload();
  await expect(family.getByText(/You viewed this profile on /)).toBeVisible();
  await expect(
    family.getByRole("button", { name: "Remove Sam from favourites" }),
  ).toBeVisible();
  await checkPage(family);
  await family.getByRole("button", { name: "Message Sam" }).click();
  await family
    .getByLabel("Message", { exact: true })
    .fill("Could you help with fractions?");
  await family.getByRole("button", { name: "Send enquiry" }).click();
  await expect(family.getByText("Message sent to the tutor.")).toBeVisible();
  await family.getByRole("button", { name: "Close" }).last().click();
  await view.click();
  await family.getByRole("link", { name: "Show next week" }).click();
  await expect(family).toHaveURL(/week=/);
  await family.getByRole("link", { name: "Back to My Tutors" }).click();
  await expect(
    family.getByText(/You viewed this profile (today|yesterday) at /),
  ).toBeVisible();

  await open(page, "Favourites");
  await expect(
    page.getByText("1 person has favourited your tutor profile"),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pat" })).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText("M20");
  await checkPage(page);
  await page.getByRole("link", { name: "View profile of Pat" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Pat's profile",
  );
  await page.getByRole("link", { name: "Back to Favourites" }).click();
  await open(page, "Profile Visits");
  await expect(page.getByRole("main")).toContainText(
    "1 person viewed your profile",
  );
  await expect(page.getByRole("heading", { name: "Pat" })).toBeVisible();
  await checkPage(page);

  await open(family, "Favourites");
  await expect(family.getByText("1 tutor saved")).toBeVisible();
  await checkPage(family);
  await family
    .getByRole("button", { name: "Remove Sam from favourites" })
    .click();
  await expect(family.getByText("No favourites yet")).toBeVisible();
  await family.context().close();

  // Nobody can open someone else's lists.
  for (const list of ["favourites", "profile-visits"]) {
    await page.goto(`/member/someone-else/${list}`);
    await expect(page).toHaveURL(new RegExp(`/member/${tutorId}/${list}$`));
  }
});

test("a tutor looks at another tutor, and cannot save them", async ({
  page,
  browser,
}) => {
  const other = await (await browser.newContext()).newPage();
  await signInAs(other, "tutor");
  const path = `/members/${idOf(other)}`;
  await other.context().close();

  await signInAs(page, "tutor");
  await page.goto(path);
  await expect(page.getByRole("button", { name: "Message Sam" })).toBeEnabled();
  await expect(page.getByRole("button", { name: /favourites/ })).toHaveCount(0);
  await open(page, "Profile Visits");
  await page.getByRole("link", { name: "Tutors you've viewed (1)" }).click();
  await expect(
    page.getByRole("heading", { name: "Recently viewed tutors" }),
  ).toBeVisible();
  await expect(page.getByText(/You viewed this profile/)).toBeVisible();
  await checkPage(page);
});

test("signed-out visitors are sent to sign in", async ({ page }) => {
  for (const list of ["favourites", "profile-visits"]) {
    await page.goto(`/member/someone/${list}`);
    await expect(page).toHaveURL(/\/sign-in\?next=\/member$/);
  }
});
