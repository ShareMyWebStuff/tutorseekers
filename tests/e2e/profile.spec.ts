import { expect, type Page } from "@playwright/test";
import {
  activityCenter,
  checkPage,
  choose,
  runSql,
  signIn,
  signInAs,
  password,
  test,
} from "./helpers";

const profilePage = /\/member\/[^/]+\/profile$/;
const main = (page: Page) => page.getByRole("main");

async function openProfile(page: Page) {
  await main(page)
    .getByRole("link", { name: "Create / Amend Profile" })
    .click();
  await expect(page).toHaveURL(profilePage);
  await expect(
    page.getByRole("heading", { level: 1, name: "My Profile" }),
  ).toBeVisible();
}

test("a parent edits their profile, and it shows at once", async ({ page }) => {
  await signInAs(page, "parent");
  await openProfile(page);
  await expect(main(page)).toContainText("Parent");
  await expect(main(page)).toContainText("Didsbury");
  await expect(main(page)).not.toContainText("M20");
  await expect(main(page)).not.toContainText("Subjects Taught");
  await checkPage(page);

  await page.getByRole("link", { name: "Edit About You", exact: true }).click();
  const about = page.getByLabel("Tell tutors more");
  const save = page.getByRole("button", { name: /^Save/ });
  await expect(save).toBeDisabled();
  await page.getByRole("button", { name: "Use this as inspiration" }).click();
  await expect(about).toHaveValue(/GCSE Maths tutor for Year 10/);
  await about.fill("We need help with fractions.");
  await checkPage(page);
  await save.click();
  await expect(page).toHaveURL(profilePage);
  await expect(main(page)).toContainText("We need help with fractions.");
  await expect(main(page)).not.toContainText("Pending");

  await page.getByRole("link", { name: "Edit profile" }).click();
  await page.getByLabel("Short summary").fill("Maths help in Stockport");
  await page.getByLabel("Display name").fill("Sammy");
  await page.getByRole("button", { name: "Find my town" }).click();
  await choose(page, "Town / City", "Stockport");
  await checkPage(page);
  await save.click();
  await expect(page).toHaveURL(profilePage);
  for (const text of ["Maths help in Stockport", "Sammy", "Stockport"]) {
    await expect(main(page)).toContainText(text);
  }
});

test("a new postcode needs a town before it is saved", async ({ page }) => {
  await signInAs(page, "student");
  await page.goto("/member/profile");
  await expect(main(page)).toContainText("Student");
  await page.getByRole("link", { name: "Edit profile" }).click();
  const save = page.getByRole("button", { name: "Save changes" });
  const postcode = page.getByLabel("Postcode");
  await postcode.fill("nonsense");
  await save.click();
  await expect(postcode).toHaveAccessibleDescription(/full postcode/);
  await postcode.fill("m202rn");
  await save.click(); // lists the towns
  await expect(page.getByRole("combobox", { name: "Town" })).toBeVisible();
  await save.click();
  await expect(
    page.getByRole("combobox", { name: "Town" }),
  ).toHaveAccessibleDescription(/between 1 and 80/);
  await choose(page, "Town / City", "Withington");
  await save.click();
  await expect(page).toHaveURL(profilePage);
  await expect(main(page)).toContainText("Withington");
});

test("a tutor's words wait for approval, and notes are shown", async ({
  page,
}) => {
  const email = await signInAs(page, "tutor");
  await openProfile(page);
  for (const name of [
    "Quick wins",
    "About You",
    "Subjects Taught",
    "Tutoring Availability",
    "Qualifications",
    "Languages",
    "Reviews",
    "Profile checklist",
  ]) {
    await expect(
      page.getByRole("heading", { level: 2, name, exact: true }),
    ).toBeVisible();
  }
  await expect(main(page)).toContainText("0%");
  await checkPage(page);

  await page.getByRole("link", { name: "Edit profile details" }).click();
  await page.getByLabel("Profile Title").fill("Friendly Maths Tutor");
  await choose(page, "Tutor online", "Yes");
  await choose(page, "Travel to students", "5 Miles");
  await checkPage(page);
  await page.getByRole("button", { name: "Save Profile Details" }).click();
  await expect(page).toHaveURL(profilePage);
  await expect(main(page)).toContainText("Friendly Maths Tutor");
  await expect(main(page)).toContainText("5 Miles");
  await expect(page.getByText("Pending verification")).toHaveCount(1);

  await page.getByRole("link", { name: "Edit About You", exact: true }).click();
  await page.getByLabel("About me").fill("I love fractions.");
  await page.getByLabel("How I teach").fill("With cake.");
  await checkPage(page);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(profilePage);
  await expect(page.getByText("Pending verification")).toHaveCount(2);
  await expect(main(page)).toContainText("With cake.");
  await expect(main(page)).toContainText("20%");

  await runSql(
    `UPDATE profile_about_changes SET methods_note = 'Say more'
      WHERE user_id = (SELECT id FROM "user" WHERE email = $1)`,
    [email],
  );
  await page.reload();
  await expect(page.getByText("Changes rejected")).toBeVisible();
  await checkPage(page);
  await page.getByRole("link", { name: "Edit About You", exact: true }).click();
  await expect(page.getByLabel("How I teach")).toHaveAccessibleDescription(
    /Say more/,
  );
  await checkPage(page);
});

test("an admin sees the short version", async ({ page }) => {
  await signInAs(page, "admin");
  await openProfile(page);
  await expect(main(page)).toContainText("Joined");
  await expect(main(page)).not.toContainText("Subjects Taught");
  await expect(main(page)).not.toContainText("Tutoring");
  await checkPage(page);
  await page.getByRole("link", { name: "Edit About You", exact: true }).click();
  await page.getByLabel("About me").fill("I run the site.");
  await checkPage(page);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(main(page)).toContainText("I run the site.");
});

test("leaving an edit asks before losing changes", async ({ page }) => {
  await signInAs(page, "parent");
  await openProfile(page);
  await page.getByRole("link", { name: "Edit About You", exact: true }).click();
  const back = page.getByRole("button", { name: "Back to Profile" });
  const about = page.getByLabel("Tell tutors more");
  await about.fill("First");
  await back.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await checkPage(page);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(about).toHaveValue("First");
  await back.click();
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(profilePage);
  await expect(main(page)).toContainText("First");

  await page.getByRole("link", { name: "Edit About You", exact: true }).click();
  await about.fill("Second");
  await back.click();
  await dialog.getByRole("button", { name: "Discard changes" }).click();
  await expect(page).toHaveURL(profilePage);
  await expect(main(page)).toContainText("First");
  await expect(main(page)).not.toContainText("Second");
});

test("a failed save says so and keeps what was typed", async ({ page }) => {
  await signInAs(page, "parent");
  await openProfile(page);
  await page.getByRole("link", { name: "Edit About You", exact: true }).click();
  const about = page.getByLabel("Tell tutors more");
  await about.fill("Keep this");
  await page.route("**/api/profile/about", (route) => route.abort());
  const save = page.getByRole("button", { name: /^Save/ });
  await save.click();
  await expect(main(page).getByRole("alert")).toContainText("Unable to save");
  await expect(about).toHaveValue("Keep this");
  await page.unroute("**/api/profile/about");
  await save.click();
  await expect(page).toHaveURL(profilePage);
});

test("people only reach their own profile, and only signed in", async ({
  page,
}) => {
  await page.goto("/member/someone-else/profile/about");
  await expect(page).toHaveURL(/\/sign-in\?next=\/member\/profile$/);
  const email = await signInAs(page, "parent");
  for (const path of ["", "/about", "/overview"]) {
    await page.goto(`/member/someone-else/profile${path}`);
    await expect(page).toHaveURL(new RegExp(`/profile${path}$`));
    expect(page.url()).not.toContain("someone-else");
  }
  await page.context().clearCookies();
  await page.goto("/member/profile");
  await signIn(page, email, password);
  await expect(page).toHaveURL(profilePage);
  await page.getByRole("link", { name: "Back to Activity Center" }).click();
  await expect(page).toHaveURL(activityCenter);
});
