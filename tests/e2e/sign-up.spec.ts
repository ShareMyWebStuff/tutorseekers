import { expect, type Page } from "@playwright/test";
import {
  checkPage,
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
  const heading = (name: string) =>
    expect(page.getByRole("heading", { name })).toBeFocused();

  await page.goto("/sign-up");
  await fill("accountType", "Tutor");
  await checkPage(page);
  await tabToButton(page, "Continue");

  await heading("Your name");
  await fill("title", "Dr");
  await fill("gender", "Prefer");
  await fill("firstName", "Samira");
  await fill("lastName", "Example");
  await fill("preferredName", "Sammy");
  await fill("mobile", "07700 900123");
  await checkPage(page);
  await keyboard.press("Enter");

  await heading("Your location");
  await fill("addressLine1", "1 Test Street");
  await fill("postcode", "M20 2RN");
  await keyboard.press("Enter"); // looks up the towns
  await expect(page.getByLabel("Town or village")).toBeVisible();
  await fill("town", "Withington");
  await expect(page.getByLabel("County")).toHaveValue("Manchester");
  await checkPage(page);
  await tabToButton(page, "Continue");

  await heading("Checks");
  for (const id of [
    "safeguarding",
    "over18",
    "rightToWork",
    "onlyAccount",
    "terms",
  ]) {
    await tabTo(page, id);
    await keyboard.press("Space");
  }
  await checkPage(page);
  await tabToButton(page, "Continue");

  await heading("Create your account");
  await fill("email", email);
  await fill("password", password);
  await fill("repeatPassword", password);
  await checkPage(page);
  await keyboard.press("Enter");
  await heading("Check your email");

  await verifyAndSignIn(page, email);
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
  await page.goto("/sign-up");
  await next.click();
  await expect(page.getByLabel("I am a")).toBeFocused();
  await expect(page.getByLabel("I am a")).toHaveAccessibleDescription(
    "Choose the type of account",
  );

  await page.getByLabel("I am a").selectOption("Parent / Guardian");
  await next.click();
  await page.getByLabel("Preferred name").fill("S");
  await next.click();
  await expect(page.getByLabel("Preferred name")).toHaveAccessibleDescription(
    /at least 2 characters/,
  );
  await page.getByLabel("Preferred name").fill("Sam");
  await next.click();

  await page.getByLabel("Postcode").fill("nonsense");
  await next.click();
  await expect(page.getByLabel("Postcode")).toHaveAccessibleDescription(
    /full postcode/,
  );
  await page.getByLabel("Postcode").fill("M20 2RN");
  await next.click();
  await page.getByLabel("Town or village").selectOption("Stockport");
  await next.click();
  await next.click();
  await expect(page.getByRole("checkbox").first()).toBeFocused();
  await checkPage(page);

  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Town or village")).toHaveValue("12");
  await page.goBack(); // the browser's own back button
  await expect(page.getByLabel("Preferred name")).toHaveValue("Sam");
  await next.click();
  await expect(page.getByLabel("Postcode")).toHaveValue("M20 2RN");
});

test("a town can be typed when the lookup fails", async ({ page }) => {
  await page.route("**/api/sign-up/places", (route) => route.abort());
  const next = page.getByRole("button", { name: "Continue" });
  await page.goto("/sign-up?type=parent");
  await next.click();
  await page.getByLabel("Preferred name").fill("Sam");
  await next.click();
  await page.getByLabel("Postcode").fill("M20 2RN");
  await next.click();
  await page.getByRole("textbox", { name: "Town or village" }).fill("Didsbury");
  await checkPage(page);
  await next.click();
  await expect(page.getByRole("heading", { name: "Checks" })).toBeVisible();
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
    page.getByRole("heading", { name: "Your location" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Preferred name")).toHaveValue("Sam");
});
