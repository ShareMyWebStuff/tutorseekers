import { expect } from "@playwright/test";
import {
  activityCenter,
  checkPage,
  newEmail,
  openHeaderMenu,
  signUpParent,
  test,
  verifyAndSignIn,
} from "./helpers";

test("the hero search offers real subjects and their levels", async ({
  page,
}) => {
  await page.goto("/");
  const subject = page.getByRole("combobox", { name: "Subject" });
  const level = page.getByRole("combobox", { name: "Level" });
  const search = page.getByRole("button", { name: "Search tutors" });
  await expect(level).toBeDisabled();

  await subject.fill("math");
  await expect(page.getByRole("option").first()).toHaveText("Maths");
  await checkPage(page);
  await subject.press("Enter");
  await expect(subject).toHaveValue("Maths");

  await level.click();
  await expect(page.getByRole("option")).toHaveText([
    "All levels",
    "Primary (Key stage 1 & 2)",
    "Secondary (Key stage 3)",
    "GCSE/Nats 3-5",
    "A-Level/Highers",
    "IB",
    "Degree+",
  ]);
  await page.getByRole("option", { name: "GCSE/Nats 3-5" }).click();
  await expect(level).toHaveText("GCSE/Nats 3-5");
  await expect(search).toBeDisabled();

  await page.getByLabel("Location / lesson mode").fill("M20 2RN");
  await expect(search).toBeEnabled();
  await page.getByRole("button", { name: "Location mode" }).click();
  await page.getByRole("menuitemradio", { name: "Online tutors only" }).click();
  await expect(page.getByLabel("Location / lesson mode")).toHaveValue(
    "Online tutors only",
  );

  // Choosing another subject clears the level.
  await subject.fill("violin");
  await page.getByRole("option", { name: "Violin" }).click();
  await expect(level).toHaveText("Select your level");
  await level.click();
  await expect(
    page.getByRole("option", { name: "Initial Grade" }),
  ).toBeVisible();
  await page.getByRole("option", { name: "Initial Grade" }).click();
  await search.click();
  await expect(page).toHaveURL(
    /^[^?]+\/tutor-search\?subject=violin&level=MUSICAL_GRADE_INIT_1_8%3A1&locationMode=online$/,
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Violin Initial Grade Tutors",
  );
});

test("only links to pages that exist lead anywhere", async ({ page }) => {
  await page.goto("/");
  await openHeaderMenu(page);
  await expect(page.getByRole("link", { name: "Sign Up" })).toBeVisible();
  const targets = await page
    .locator("a")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  // Searches for a subject all lead to the same page.
  const inside = targets
    .filter((href) => href !== "#main")
    .map((href) => href?.replace(/^(\/tutor-search)\?.*/, "$1"));
  expect(new Set(inside)).toEqual(
    new Set([
      "#",
      "/",
      "/sign-in",
      "/sign-up",
      "/become-a-tutor",
      "/tutor-search",
      "/company/legal/terms",
      "/company/legal/privacy",
      "/company/legal/cookie",
      "/company/legal/safeguarding",
      "/company/faq",
    ]),
  );

  await page.goto("/");
  const cta = page.getByRole("link", { name: "View all articles" });
  await cta.click();
  await expect(page).toHaveURL("/");
  await expect(cta).toBeInViewport();
});

test("signed-in people go from the home page to their activity center", async ({
  page,
}) => {
  const email = newEmail();
  await signUpParent(page, email);
  await verifyAndSignIn(page, email);
  await page.goto("/");
  await expect(page).toHaveURL(activityCenter);
  await openHeaderMenu(page);
  await expect(page.getByRole("button", { name: "Sign Out" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Home", exact: true }),
  ).toHaveAttribute("href", activityCenter);
});
