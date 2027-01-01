import { expect, type Page } from "@playwright/test";
import { addDays, showDate, ukToday, weekStart } from "@/lib/availability";
import { activityCenter, checkPage, signInAs, test } from "./helpers";

const nextMonday = addDays(weekStart(ukToday()), 7);

test("a tutor adds, changes and deletes availability", async ({ page }) => {
  await signInAs(page, "tutor");
  await page.goto("/member/profile");
  const main = page.getByRole("main");
  await expect(main).toContainText("No tutoring availability has been set up");
  await page.getByRole("link", { name: "Set availability" }).click();
  await expect(main).toContainText("No availability yet.");
  await checkPage(page);

  await page.getByRole("button", { name: "Add Availability" }).click();
  const dialog = page.getByRole("dialog");
  const carryOn = dialog.getByRole("button", { name: "Continue" });
  await dialog.getByRole("radio", { name: /Repeat availability/ }).click();
  await checkPage(page);
  await carryOn.click();

  await expect(dialog).toContainText("Step 2 of 4");
  await dialog.getByLabel("Start date").fill(nextMonday);
  await dialog.getByLabel("End time").fill("09:30");
  await dialog.getByRole("checkbox", { name: "No end date" }).click();
  await carryOn.click();
  await expect(dialog.getByLabel("End time")).toHaveAccessibleDescription(
    /at least an hour/,
  );
  await checkPage(page);
  await dialog.getByLabel("End time").fill("12:00");
  await carryOn.click();

  await carryOn.click();
  await expect(dialog).toContainText("Choose at least one day.");
  await dialog.getByRole("checkbox", { name: "Monday" }).click();
  await dialog.getByRole("checkbox", { name: "Wednesday" }).click();
  await checkPage(page);
  await carryOn.click();
  await dialog.getByRole("radio", { name: /Message for/ }).click();
  await expect(dialog).toContainText("Monday, Wednesday");
  await checkPage(page);
  await dialog.getByRole("button", { name: "Add Availability" }).click();

  await expect(dialog).toBeHidden();
  await expect(main).toContainText("Availability added.");
  await expect(main).toContainText("Every Monday, Wednesday");
  await expect(main).toContainText("Message me first");
  await checkPage(page);

  // The same Monday again is refused, and the dialog stays open.
  await page.getByRole("button", { name: "Add Availability" }).click();
  await carryOn.click();
  await dialog.getByLabel("Start date").fill(nextMonday);
  await carryOn.click();
  await expect(dialog).toContainText("Step 3 of 3");
  await dialog.getByRole("button", { name: "Add Availability" }).click();
  await expect(dialog).toContainText("This overlaps availability");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: /^Edit Monday/ }).click();
  for (let step = 0; step < 3; step++) await carryOn.click();
  await dialog.getByRole("radio", { name: /Request bookings/ }).click();
  await dialog.getByRole("button", { name: "Save Availability" }).click();
  await expect(main).toContainText("Booking requests allowed");

  await page.getByRole("link", { name: "Back to Profile" }).click();
  await expect(main).toContainText("20%");
  await page.getByRole("link", { name: "Show next week" }).click();
  const monday = page.getByRole("list", {
    name: showDate(nextMonday, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  });
  await expect(monday).toContainText("09:00 - 12:00");
  await checkPage(page);
  await page.getByRole("link", { name: "Show previous week" }).click();
  await expect(
    page.getByRole("link", { name: "Show previous week" }),
  ).toBeHidden();

  await page.getByRole("link", { name: "Manage Tutoring" }).click();
  await page.getByRole("button", { name: /^Delete Monday/ }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(main).toContainText("No availability yet.");
});

async function addTimeOff(page: Page) {
  await page.getByRole("link", { name: "Holidays / Illness" }).click();
  await expect(page.getByText("No blocked times added yet.")).toBeVisible();
  const add = page.getByRole("button", { name: "Add blocked time" });
  await page.getByLabel("First day").fill(nextMonday);
  await page.getByLabel("Last day").fill(ukToday());
  await add.click();
  await expect(page.getByLabel("Last day")).toHaveAccessibleDescription(
    /must be after the start/,
  );
  await checkPage(page);
  await page.getByLabel("Last day").fill(addDays(nextMonday, 3));
  await page.getByLabel("From").fill("10:00");
  await page.getByLabel("Note").fill("Seaside");
  await add.click();
  await expect(page.getByText("Blocked time added.")).toBeVisible();
  await expect(page.getByText("Seaside")).toBeVisible();
  await expect(page.getByLabel("Note")).toHaveValue("");
  await checkPage(page);
}

test("a tutor's time off shows on their profile", async ({ page }) => {
  await signInAs(page, "tutor");
  await addTimeOff(page);
  await page.getByRole("link", { name: "Back to Activity Center" }).click();
  await page.getByRole("link", { name: "Tutoring Availability" }).click();
  await page.getByRole("button", { name: "Add Availability" }).click();
  const dialog = page.getByRole("dialog");
  const carryOn = dialog.getByRole("button", { name: "Continue" });
  await carryOn.click();
  await dialog.getByLabel("Start date").fill(nextMonday);
  await dialog.getByLabel("End time").fill("12:00");
  await carryOn.click();
  await dialog.getByRole("button", { name: "Add Availability" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("link", { name: "Back to Activity Center" }).click();
  await expect(page).toHaveURL(activityCenter);

  await page.goto(`/member/profile`);
  await page.getByRole("link", { name: "Show next week" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "10:00 - 12:00 unavailable" }),
  ).toBeVisible();
  await expect(page.getByText(/Red times are unavailable/)).toBeVisible();
  // The reason is theirs alone, so it is not on the profile.
  await expect(page.getByText("Seaside")).toBeHidden();
  await checkPage(page);
});

test("a parent keeps time off, but has no availability page", async ({
  page,
}) => {
  await signInAs(page, "parent");
  await addTimeOff(page);
  await page.getByRole("button", { name: /^Delete/ }).click();
  await expect(page.getByText("No blocked times added yet.")).toBeVisible();
  await page.goto("/member/someone-else/profile/availability");
  await expect(page).toHaveURL(/\/profile$/);
});
