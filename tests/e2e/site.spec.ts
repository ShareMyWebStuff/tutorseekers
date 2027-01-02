import { expect } from "@playwright/test";
import {
  activityCenter,
  checkPage,
  emailLink,
  newEmail,
  openHeaderMenu,
  password,
  signIn,
  signUpParent,
  test,
  verifyAndSignIn,
} from "./helpers";

for (const path of [
  "/",
  "/become-a-tutor",
  "/tutor-search",
  "/company/legal/terms",
  "/company/legal/privacy",
  "/company/legal/cookie",
  "/company/legal/safeguarding",
  "/company/faq",
  "/sign-in",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/verify-email?status=email-change",
]) {
  test(`${path} works and is accessible`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await checkPage(page);
    await openHeaderMenu(page);
    await expect(page.getByRole("link", { name: "Sign Up" })).toBeVisible();
  });
}

test("the footer leads to each legal page", async ({ page }) => {
  await page.goto("/");
  for (const [link, doc, heading] of [
    ["Terms", "terms", "Terms and conditions"],
    ["Privacy", "privacy", "Privacy policy"],
    ["Cookie", "cookie", "Cookie Policy"],
    ["Safeguarding", "safeguarding", "Safeguarding Policy"],
  ]) {
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: link, exact: true })
      .click();
    await expect(page).toHaveURL(`/company/legal/${doc}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(
      page
        .getByRole("navigation", { name: "Legal documents" })
        .getByRole("link", { name: link }),
    ).toHaveAttribute("aria-current", "page");
  }
  const missing = await page.request.get("/company/legal/other");
  expect(missing.status()).toBe(404);
});

test("the footer leads to the FAQs, which can be searched", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "FAQs", exact: true })
    .click();
  await expect(page).toHaveURL("/company/faq");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Frequently asked questions",
  );

  const questions = page.getByRole("main").getByRole("heading", { level: 3 });
  await expect(questions).toHaveCount(8);
  const search = page.getByLabel("Search FAQs");
  await search.fill("HOMEWORK");
  await expect(questions).toHaveCount(1);
  const answer = page.getByText("You will have access to all the lessons");
  await expect(answer).toBeHidden();
  await questions.getByRole("button").click();
  await expect(answer).toBeVisible();
  await checkPage(page);

  await search.fill("zebra");
  await expect(questions).toHaveCount(0);
  await expect(page.getByText("No FAQs found.")).toBeVisible();
  await search.fill("");
  await expect(questions).toHaveCount(8);
});

test("signed-out visitors cannot use protected pages or the search", async ({
  page,
  request,
}) => {
  for (const path of [
    "/places",
    "/dashboard",
    "/member",
    "/member/reset-password",
    "/member/change-email",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(`/sign-in?next=${path}`);
  }
  await page.goto("/member/someone/activity-center");
  await expect(page).toHaveURL("/sign-in?next=/member");
  const response = await request.post("/api/places", {
    data: { postcode: "M20" },
  });
  expect(response.status()).toBe(401);
});

test("the sign-in page explains what went wrong", async ({ page }) => {
  await page.goto("/sign-in");
  const email = page.getByLabel("Email", { exact: true });
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription(/email/);
  await checkPage(page);

  const secret = page.getByLabel("Password", { exact: true });
  await secret.fill(password);
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(secret).toHaveAttribute("type", "text");

  const unverified = newEmail();
  await signUpParent(page, unverified);
  await page.goto("/sign-in");
  await signIn(page, unverified, password);
  await expect(page.getByText("verify your email address first")).toBeVisible();
  await checkPage(page);
  await page.getByRole("link", { name: "Resend verification email" }).click();
  await expect(page).toHaveURL("/verify-email");
});

test("someone resets a forgotten password", async ({ page }) => {
  const email = newEmail();
  await signUpParent(page, email);
  await verifyAndSignIn(page, email);
  await openHeaderMenu(page);
  await page.getByRole("button", { name: "Sign Out" }).click();
  await expect(page).toHaveURL("/");
  await openHeaderMenu(page);
  await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();

  await page.goto("/forgot-password");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send me a reset link" }).click();
  await expect(page.getByRole("status")).toBeVisible();

  await page.goto(await emailLink(email, "Your TutorSeekers password reset"));
  await page.getByLabel("New password", { exact: true }).fill("a new password");
  await page.getByLabel("Repeat new password").fill("a new password");
  await page.getByRole("button", { name: "Change my password" }).click();
  await page.getByRole("main").getByRole("link", { name: "Sign in" }).click();

  await signIn(page, email, password);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "do not match an account",
  );
  await signIn(page, email, "a new password");
  await expect(page).toHaveURL(activityCenter);
});

test("a signed-in person searches for nearby places", async ({ page }) => {
  const email = newEmail();
  await signUpParent(page, email);
  await verifyAndSignIn(page, email);
  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Find nearby places" }).click();

  const search = async (postcode: string) => {
    await page.getByLabel("Postcode").fill(postcode);
    await page
      .getByRole("main")
      .getByRole("button", { name: "Search" })
      .click();
  };
  await search("m202rn");
  const rows = page.getByRole("row");
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(1)).toContainText(/Didsbury\s*Manchester\s*0\.1 miles/);
  await checkPage(page);

  await search("M20 9ZZ");
  await expect(page.getByText("these distances are approximate")).toBeVisible();
  await search("ZE1 0AA");
  await expect(
    page.getByRole("heading", { name: "No places within 15 miles" }),
  ).toBeVisible();
  await search("M");
  await expect(page.getByLabel("Postcode")).toHaveAccessibleDescription(
    /more of the postcode/,
  );
  await search("12345");
  await expect(page.getByLabel("Postcode")).toHaveAccessibleDescription(
    /does not look like a UK postcode/,
  );
  await checkPage(page);
});
