import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";
import { Client } from "pg";
import { testDatabaseUrl } from "../db/test-url";
import { serverLog } from "./server-log";

/** Each test looks like a different visitor, so they do not share limits. */
export const test = base.extend({
  context: async ({ context }, provide) => {
    await context.setExtraHTTPHeaders({
      "x-real-ip": `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 255)).join(".")}`,
    });
    await provide(context);
  },
});

export const password = "correct horse battery";
export const newEmail = () => `${randomUUID().slice(0, 12)}@example.com`;

/** The link in the last email to this address with this subject. */
export async function emailLink(to: string, subject: string): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(
      async () => {
        const log = await readFile(serverLog, "utf8");
        const start = log.lastIndexOf(`--- Email to ${to}: ${subject}`);
        const text = start < 0 ? "" : log.slice(start).split("--- End ---")[0];
        link =
          /https?:\/\/\S*token=[^\s\]]+|https?:\/\/\S*\/api\/auth\/reset-password\/[^\s\]]+/.exec(
            text,
          )?.[0];
        return link;
      },
      { message: `an email to ${to}: ${subject}` },
    )
    .toBeTruthy();
  return link!;
}

/**
 * Brand colours from the original site that miss WCAG AA for small text: grey,
 * teal, dark gold, orange and blue text, and white text on orange or teal. Kept at Dave's request.
 */
const lowContrastText = ["#6b7d94", "#1fa7a0", "#a97a00", "#f05a28", "#1685d9"];
const lowContrastBackground = ["#f05a28", "#d94e1f", "#1fa7a0"];

type ContrastData = { fgColor?: string; bgColor?: string };

function isBrandContrast({ fgColor, bgColor }: ContrastData): boolean {
  return (
    lowContrastText.includes(fgColor ?? "") ||
    lowContrastBackground.includes(bgColor ?? "")
  );
}

/** Finds common accessibility problems, and sideways scrolling. */
export async function checkPage(page: Page): Promise<void> {
  // Labels are only joined to their fields once the page's scripts have run.
  await page.waitForLoadState();
  // After a move within the site, Next.js sets the title just after the page.
  await expect(page).toHaveTitle(/\S/);
  // Colours are only right once any fade has finished.
  await expect(page.locator("[data-starting-style]")).toHaveCount(0);
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((a) => a.finished)),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const problems = violations.flatMap(({ id, nodes }) =>
    nodes
      .filter(
        ({ any }) =>
          id !== "color-contrast" ||
          !any.every(({ data }) => isBrandContrast(data as ContrastData)),
      )
      .map(({ html }) => `${id}: ${html}`),
  );
  expect(problems).toEqual([]);
  // Not window.innerWidth, which grows with a page that is too wide on a phone.
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
}

/** On a phone the header links are inside a menu. */
export async function openHeaderMenu(page: Page): Promise<void> {
  // Before the styles arrive, the phone's menu button shows on a computer too.
  await page.waitForLoadState();
  const menu = page.getByRole("button", { name: "Open menu" });
  if (await menu.isVisible()) await menu.click();
}

/** Opens a dropdown in the sign-up form and picks from it. */
export async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

export async function signUpParent(
  page: Page,
  email: string,
  { finish = true } = {},
): Promise<void> {
  const next = () => page.getByRole("button", { name: "Continue" }).click();
  await page.goto("/sign-up?type=parent");
  await next();
  await page.getByLabel("Preferred Name").fill("Sam");
  await next();
  await page.getByLabel("Postcode").fill("m202rn");
  await page.getByRole("button", { name: "Find my town" }).click();
  await choose(page, "Town", "Didsbury");
  await next();
  for (const box of await page.getByRole("checkbox").all()) await box.click();
  await next();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Repeat password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Create Account", exact: true })
    .click();
  if (!finish) return;
  await expect(
    page.getByRole("heading", { name: "Check your inbox" }),
  ).toBeVisible();
}

/** Where people land when they sign in. */
export const activityCenter = /\/member\/[^/]+\/activity-center$/;

export async function verifyAndSignIn(page: Page, email: string) {
  await page.goto(await emailLink(email, "Please verify"));
  await page.getByRole("main").getByRole("link", { name: "Sign in" }).click();
  await signIn(page, email, password);
  await expect(page).toHaveURL(activityCenter);
}

export async function signIn(page: Page, email: string, secret: string) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page
    .getByRole("main")
    .getByRole("button", { name: "Sign In", exact: true })
    .click();
}

/** Changes the site's database directly, for what no page can do yet. */
export async function runSql(query: string, values: unknown[]) {
  const url = testDatabaseUrl();
  url.pathname = "/tutorseekers_e2e";
  const client = new Client({ connectionString: url.href });
  await client.connect();
  await client.query(query, values);
  await client.end();
}

/** Signs up as a parent, changes the account type, then signs in. */
export async function signInAs(
  page: Page,
  role: "parent" | "student" | "tutor" | "admin",
): Promise<string> {
  const email = newEmail();
  await signUpParent(page, email);
  await runSql(`UPDATE "user" SET role = $1 WHERE email = $2`, [role, email]);
  await verifyAndSignIn(page, email);
  return email;
}
