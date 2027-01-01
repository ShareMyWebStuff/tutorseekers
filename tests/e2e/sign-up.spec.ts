import { expect, type Page } from "@playwright/test";
import {
  checkPage,
  choose,
  newEmail,
  password,
  signUpParent,
  test,
  verifyAndSignIn,
} from "./helpers";

test("a parent signs up, verifies and sees their dashboard", async ({
  page,
}) => {
  const email = newEmail();
  await signUpParent(page, email);
  await checkPage(page);

  // Nothing personal is left in the browser.
  const stored = await page.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }]),
  );
  for (const secret of [password, email, "M20"]) {
    expect(stored).not.toContain(secret);
    expect(page.url()).not.toContain(secret);
  }

  await verifyAndSignIn(page, email);
  await page.goto("/dashboard");
  const details = page.locator("dl");
  await expect(details).toContainText("Sam");
  await expect(details).toContainText("Parent / Guardian");
  await expect(details).toContainText("Didsbury, Manchester");
  await expect(page.locator("body")).not.toContainText("M20 2RN");
  await checkPage(page);
});

/** Moves to a control with the Tab key alone. */
async function tabTo(page: Page, id: string) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    // A checkbox keeps its id on the hidden input beside it.
    const ids = await page.evaluate(() => [
      document.activeElement?.id,
      document.activeElement?.nextElementSibling?.id,
    ]);
    if (ids.includes(id)) return;
  }
  throw new Error(`Tab never reached ${id}`);
}

test("a tutor signs up using only the keyboard", async ({ page }) => {
  const email = newEmail();
  const { keyboard } = page;
  const fill = async (id: string, text: string) => {
    await tabTo(page, id);
    await keyboard.type(text);
  };
  const pick = async (id: string, text: string) => {
    await tabTo(page, id);
    await keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible();
    await keyboard.type(text);
    await expect(
      page.getByRole("option", { name: text }).first(),
    ).toBeFocused();
    await keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(page.locator(`#${id}`)).toContainText(text);
  };
  const heading = (name: string) =>
    expect(page.getByRole("heading", { name })).toBeFocused();

  await page.goto("/sign-up");
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await checkPage(page);
  const first = page.getByRole("radio", { name: "Parent / Guardian" });
  for (let i = 0; i < 40; i++) {
    await keyboard.press("Tab");
    if (await first.evaluate((el) => el === document.activeElement)) break;
  }
  await keyboard.press("ArrowDown");
  await keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /^Tutor/ })).toBeChecked();
  await tabToButton(page, "Continue");

  await heading("Account name");
  await pick("title", "Dr");
  await pick("gender", "Prefer not");
  await fill("preferredName", "Sammy");
  await fill("firstName", "Samira");
  await fill("lastName", "Example");
  await checkPage(page);
  await keyboard.press("Enter");

  await heading("Account address");
  await fill("addressLine1", "1 Test Street");
  await fill("postcode", "M20 2RN");
  await keyboard.press("Enter"); // looks up the towns
  await expect(page.getByLabel("Town")).toBeVisible();
  await pick("town", "Withington");
  await expect(page.getByLabel("County")).toHaveValue("Manchester");
  await expect(page.getByRole("main")).not.toContainText("GeoNames");
  await checkPage(page);
  await tabToButton(page, "Continue");

  await heading("Account checks");
  for (const id of [
    "safeguarding",
    "over18",
    "rightToWork",
    "onlyAccount",
    "terms",
  ]) {
    await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
    await tabTo(page, id);
    await keyboard.press("Space");
  }
  await checkPage(page);
  await tabToButton(page, "Continue");

  await heading("Thank you for entering your account information");
  await fill("email", email);
  await fill("password", password);
  await fill("repeatPassword", password);
  await checkPage(page);
  await keyboard.press("Enter");
  await heading("Check your inbox");

  await verifyAndSignIn(page, email);
  await expect(
    page.getByRole("heading", { name: "Get verified to start tutoring" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Bank" })).toBeVisible();
  await checkPage(page);
  await page.goto("/dashboard");
  await expect(page.locator("dl")).toContainText("Tutor");
  await expect(page.locator("dl")).toContainText("Withington, Manchester");
});

async function tabToButton(page: Page, name: string) {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(
      () => document.activeElement?.textContent,
    );
    if (focused === name) return page.keyboard.press("Enter");
  }
  throw new Error(`Tab never reached the ${name} button`);
}

test("going back keeps what was entered, and errors sit beside fields", async ({
  page,
}) => {
  const next = page.getByRole("button", { name: "Continue" });
  const create = page.getByRole("button", {
    name: "Create Account",
    exact: true,
  });
  await page.goto("/sign-up");
  await expect(next).toBeDisabled();
  await page.getByText("Student", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /^Student/ })).toBeChecked();
  await next.click();
  const name = page.getByLabel("Preferred Name");
  await name.fill("S");
  await next.click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription(
    "Preferred Name must be between 2 and 50 characters.",
  );
  await name.fill("Sam");
  await expect(name).toHaveAccessibleDescription("");
  await next.click();

  await page.getByLabel("Postcode").fill("nonsense");
  await next.click();
  await expect(page.getByLabel("Postcode")).toHaveAccessibleDescription(
    /full postcode/,
  );
  await page.getByLabel("Postcode").fill("M20 2RN");
  await next.click();
  await expect(page.getByLabel("Town")).toBeVisible();
  await next.click();
  await expect(page.getByLabel("Town")).toHaveAccessibleDescription(
    "Town must be between 1 and 80 characters.",
  );
  await choose(page, "Town", "Stockport");
  await next.click();
  await expect(next).toBeDisabled();

  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Town")).toHaveText("Stockport");
  await page.goBack(); // the browser's own back button
  await expect(name).toHaveValue("Sam");
  await next.click();
  await expect(page.getByLabel("Postcode")).toHaveValue("M20 2RN");
  await next.click();
  // Anywhere on the row ticks its box, once.
  for (const label of await page.locator("form label").all()) {
    await label.click();
  }
  await next.click();

  await create.click();
  await expect(page.getByLabel("Email", { exact: true })).toBeFocused();
  await expect(
    page.getByLabel("Repeat password", { exact: true }),
  ).toHaveAccessibleDescription(
    "Repeat password must be at least 8 characters.",
  );
  await checkPage(page);
  const secret = page.getByLabel("Password", { exact: true });
  await secret.fill(password);
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(secret).toHaveAttribute("type", "text");

  await page
    .getByRole("button", { name: "Create account with Google" })
    .click();
  await expect(page.getByText("Google is not available yet")).toBeVisible();
  await expect(secret).toHaveValue(password);
});

test("another verification email can be sent after a minute", async ({
  page,
}) => {
  await page.clock.install();
  const email = newEmail();
  await signUpParent(page, email);
  await expect(page.getByText("Resend email available in")).toBeVisible();
  await page.clock.runFor(61_000);
  const sent = page.waitForResponse("**/api/auth/send-verification-email");
  await page.getByRole("button", { name: "Resend verification email" }).click();
  expect((await sent).ok()).toBe(true);
  await expect(page.getByText("Resend email available in")).toBeVisible();
});

test("a town can be typed when the lookup fails", async ({ page }) => {
  await page.route("**/api/sign-up/places", (route) => route.abort());
  const next = page.getByRole("button", { name: "Continue" });
  await page.goto("/sign-up?type=parent");
  await next.click();
  await page.getByLabel("Preferred Name").fill("Sam");
  await next.click();
  await page.getByLabel("Postcode").fill("M20 2RN");
  await next.click();
  await page.getByRole("textbox", { name: "Town" }).fill("Didsbury");
  await checkPage(page);
  await next.click();
  await expect(
    page.getByRole("heading", { name: "Account checks" }),
  ).toBeVisible();
});

test("a town the server rejects sends the person back to that step", async ({
  page,
}) => {
  await page.route("**/api/sign-up", (route) =>
    route.fulfill({
      status: 422,
      json: { message: "Choose your town again." },
    }),
  );
  await signUpParent(page, newEmail(), { finish: false });
  await expect(page.getByText("Choose your town again.")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Account address" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Preferred Name")).toHaveValue("Sam");
});
