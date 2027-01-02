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

for (const [role, count] of [
  ["parent", 2],
  ["student", 2],
  ["tutor", 6],
  ["admin", 2],
] as const) {
  test(`the orange buttons on a ${role}'s profile all match`, async ({
    page,
  }) => {
    await signInAs(page, role);
    await openProfile(page);
    const buttons = await main(page)
      .getByRole("link")
      .evaluateAll((links) =>
        links.flatMap((link) => {
          const style = getComputedStyle(link);
          if (style.backgroundColor !== "rgb(240, 90, 40)") return [];
          const { width, height } = link.getBoundingClientRect();
          return [`${width}x${height} ${style.borderRadius} ${style.fontSize}`];
        }),
      );
    expect(buttons).toHaveLength(count);
    expect(new Set(buttons).size).toBe(1);
  });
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

test("a tutor adds, edits and deletes subjects", async ({ page }) => {
  await signInAs(page, "tutor");
  await openProfile(page);
  await page.getByRole("link", { name: "Edit Subjects Taught" }).click();
  await expect(page).toHaveURL(/\/profile\/subjects$/);
  const subject = page.getByRole("combobox", { name: "Subject" });
  const inPerson = page.getByLabel("In-person hourly rate");
  const add = page.getByRole("button", { name: "Add subject" });
  await add.click();
  await expect(subject).toHaveAccessibleDescription(/select a subject/);
  await expect(subject).toBeFocused();

  async function addMaths(level: string, rate: string) {
    await subject.fill("maths");
    await page.getByRole("option", { name: "Maths", exact: true }).click();
    await page.getByRole("checkbox", { name: level }).click();
    await inPerson.fill(rate);
    await add.click();
    await expect(page.getByText(/added successfully/)).toBeVisible();
    // The list is read again after saving. Its buttons are off until then.
    await expect(
      page.getByRole("button", { name: `Edit Maths (${level}` }),
    ).toBeEnabled();
  }
  await subject.fill("zzz");
  await expect(page.getByText("No subjects found.")).toBeVisible();
  await addMaths("GCSE", "30");
  await expect(subject).toHaveValue("");
  await addMaths("Degree", "45.50");
  await checkPage(page);

  await page.getByRole("button", { name: /^Edit Maths \(GCSE/ }).click();
  await expect(page.getByRole("heading", { name: "Edit Maths" })).toBeFocused();
  await expect(subject).toBeDisabled();
  await expect(inPerson).toHaveValue("30.00");
  await page.getByRole("checkbox", { name: "GCSE" }).click();
  await page.getByRole("checkbox", { name: "A-Level" }).click();
  await page.getByLabel("Online hourly rate").fill("20");
  await checkPage(page);
  await page.getByRole("button", { name: "Save subject" }).click();
  await expect(
    page.getByRole("button", { name: "Edit Maths (A-Level/Highers)" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Edit/ })).toHaveCount(2);

  await page.getByRole("button", { name: "Back to Profile" }).click();
  await expect(page).toHaveURL(profilePage);
  await expect(main(page)).toContainText("20%");
  const show = page.getByRole("button", { name: "Show levels for Maths" });
  // A phone shows the levels without asking.
  if (await show.isVisible()) {
    await expect(main(page)).toContainText("£30-£45.50");
    await show.click();
  }
  await expect(page.getByText("A-Level/Highers")).toBeVisible();
  await expect(page.getByText("GCSE/Nats")).toHaveCount(0);
  await checkPage(page);

  await page.getByRole("link", { name: "Edit Subjects Taught" }).click();
  await page.getByRole("button", { name: "Delete Maths (Degree+)" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await checkPage(page);
  await dialog.getByRole("button", { name: "Keep subject" }).click();
  await expect(page.getByRole("button", { name: /^Delete/ })).toHaveCount(2);
  await page.getByRole("button", { name: "Delete Maths (Degree+)" }).click();
  await dialog.getByRole("button", { name: "Delete subject" }).click();
  await expect(page.getByRole("button", { name: /^Delete/ })).toHaveCount(1);
});

test("a tutor adds, edits and deletes languages", async ({ page }) => {
  await signInAs(page, "tutor");
  await openProfile(page);
  await page.getByRole("link", { name: "Edit Languages" }).click();
  const add = page.getByRole("button", { name: "Add language" });
  await add.click();
  await expect(
    page.getByRole("combobox", { name: "Spoken" }),
  ).toHaveAccessibleDescription("Spoken proficiency must be selected.");
  await checkPage(page);
  await choose(page, "Language", "French");
  await choose(page, "Native speaker?", "Yes");
  await choose(page, "Spoken proficiency", "Master");
  await choose(page, "Written proficiency", "Advanced");
  await add.click();
  await expect(page.getByText("French added")).toBeVisible();
  await page.getByRole("button", { name: "Edit French" }).click();
  await choose(page, "Written proficiency", "Superior");
  await checkPage(page);

  // Leaving part way offers to save, then goes back.
  await page.getByRole("button", { name: "Back to Profile" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save changes" })
    .click();
  await expect(page).toHaveURL(profilePage);
  await expect(main(page)).toContainText("Superior");
  await expect(main(page)).not.toContainText("No languages entered.");
  await checkPage(page);

  await page.getByRole("link", { name: "Edit Languages" }).click();
  await page.getByRole("button", { name: "Delete French" }).click();
  await expect(page.getByText("No languages entered.")).toBeVisible();
});

test("only tutors reach the subjects and languages pages", async ({ page }) => {
  await signInAs(page, "parent");
  for (const part of ["subjects", "languages"]) {
    await page.goto(`/member/someone-else/profile/${part}`);
    await expect(page).toHaveURL(profilePage);
  }
});
