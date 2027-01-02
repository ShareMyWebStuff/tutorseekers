import { expect, type Page } from "@playwright/test";
import { checkPage, openHeaderMenu, runSql, signInAs, test } from "./helpers";

const filters = (page: Page) =>
  page.getByRole("button", { name: /^Show Filters/ });
const cards = (page: Page) => page.getByRole("link", { name: /^View Profile/ });

test("a parent finds a tutor, saves them and comes back to the search", async ({
  page,
}, { project }) => {
  test.slow();
  // Tests run side by side, so each screen size has a subject to itself.
  const subject = project.name === "phone" ? "Astronomy" : "Sociology";
  const slug = subject.toLowerCase();

  const email = await signInAs(page, "tutor");
  await runSql(
    `UPDATE profiles SET preferred_name = 'Robin', gender = 'Female'
     WHERE user_id = (SELECT id FROM "user" WHERE email = $1)`,
    [email],
  );
  await runSql(
    `INSERT INTO profile_subjects
       (user_id, subject_id, group_code, position, in_person_pence)
     SELECT u.id, s.id, 'ACADEMIC', 3, 4000
     FROM "user" u, subjects s WHERE u.email = $1 AND s.name = $2`,
    [email, subject],
  );

  await page.context().clearCookies();
  await signInAs(page, "parent");
  await openTutorSearch(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Find a Tutor",
  );

  const box = page.getByRole("combobox", { name: "Subject" });
  const search = page
    .getByRole("main")
    .getByRole("button", { name: "Search", exact: true });
  await box.fill("nonsense");
  await search.click();
  await expect(page.getByText("Select a subject from the list.")).toBeVisible();
  await box.fill(subject);
  await page.getByRole("option", { name: subject, exact: true }).click();
  await page.getByLabel("Enter Location").fill("m202rn");
  await search.click();

  // The address never holds the whole postcode.
  await expect(page).toHaveURL(`/tutor-search?subject=${slug}&location=M20+2`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    `${subject} Tutors`,
  );
  await expect(page.getByText("1 tutor found")).toBeVisible();
  await expect(page.getByText("£40", { exact: true })).toBeVisible();
  await expect(page.getByText("Didsbury", { exact: true })).toBeVisible();
  await checkPage(page);

  await filters(page).click();
  await page.getByRole("button", { name: "Gender - All" }).click();
  await page.getByRole("radio", { name: "Male", exact: true }).click();
  await page.getByRole("button", { name: "Price - All" }).click();
  await page.getByRole("slider", { name: "Lowest price" }).press("ArrowRight");
  await page.getByRole("button", { name: "Availability - All" }).click();
  await page.getByRole("button", { name: /^Tuition Experience/ }).click();
  await page.getByRole("button", { name: /^International/ }).click();
  await checkPage(page);
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/gender=male/);
  await expect(page.getByText("No tutors matched this search")).toBeVisible();
  await page.getByRole("link", { name: "Remove Gender: Male filter" }).click();
  await expect(page).not.toHaveURL(/gender/);
  await expect(page).toHaveURL(/minPrice/);
  await expect(cards(page)).toHaveCount(1);

  await page.getByRole("button", { name: "Add Robin to favourites" }).click();
  await expect(
    page.getByRole("button", { name: "Remove Robin from favourites" }),
  ).toBeEnabled();
  const results = page.url();
  await cards(page).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Robin");
  await page.getByRole("link", { name: "Back to Search" }).click();
  await expect(page).toHaveURL(results);
  await expect(
    page.getByRole("button", { name: "Remove Robin from favourites" }),
  ).toBeVisible();

  // They do not teach online, and a place we do not know has nobody near it.
  await page.getByRole("button", { name: "Location mode" }).click();
  await page.getByRole("menuitemradio", { name: "Tutor online" }).click();
  await search.click();
  await expect(page).toHaveURL(/locationMode=online/);
  await expect(page.getByText("0 tutors found")).toBeVisible();
  await page.goto(`/tutor-search?subject=${slug}&location=Atlantis`);
  await expect(
    page.getByText("We could not find that town or postcode."),
  ).toBeVisible();
  await checkPage(page);
});

test("visitors can search but not save tutors", async ({ page }) => {
  await page.goto("/tutor-search?sort=price-low");
  await expect(page.getByRole("status")).toContainText(/tutors? found/);
  await expect(page.getByRole("button", { name: /favourites/ })).toHaveCount(0);
  await page.getByRole("combobox", { name: "Sort by" }).click();
  await page.getByRole("option", { name: "Price: high to low" }).click();
  await expect(page).toHaveURL("/tutor-search?sort=price-high");
});

/** Through the Search menu, as people would. */
async function openTutorSearch(page: Page) {
  await openHeaderMenu(page);
  await page
    .getByRole("navigation", { name: "Primary navigation" })
    .getByRole("button", { name: "Search", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Tutor Search", exact: true })
    .or(page.getByRole("menuitem", { name: "Tutor Search", exact: true }))
    .click();
  await expect(page).toHaveURL("/tutor-search");
}
