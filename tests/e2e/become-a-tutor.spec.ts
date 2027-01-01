import { expect } from "@playwright/test";
import { checkPage, openHeaderMenu, test } from "./helpers";

test("the header button leads to the tutor page, then tutor sign-up", async ({
  page,
}) => {
  await page.goto("/");
  await openHeaderMenu(page);
  await page
    .getByRole("link", { name: "Become a Tutor", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL("/become-a-tutor");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Keep 100% of your lesson fees",
  );
  await expect(page.getByRole("dialog")).toBeHidden();

  await page
    .getByRole("main")
    .getByRole("link", { name: "Become a tutor", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL("/sign-up?type=tutor");
  await page.getByRole("button", { name: "Continue" }).click();
  // Only tutors are asked for a title.
  await expect(page.getByRole("combobox", { name: "Title" })).toBeVisible();
});

test("the tutor questions open and close", async ({ page }) => {
  await page.goto("/become-a-tutor");
  const question = page.getByRole("button", { name: "How do payments work?" });
  const answer = page.getByText("You can use Stripe Connect so payments go");
  await expect(answer).toBeHidden();
  await question.click();
  await expect(answer).toBeVisible();
  await checkPage(page);
  await question.click();
  await expect(answer).toBeHidden();
});
