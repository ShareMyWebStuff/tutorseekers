import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";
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

/** Finds common accessibility problems, and sideways scrolling. */
export async function checkPage(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" ")}`),
  ).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

export async function signUpParent(
  page: Page,
  email: string,
  { finish = true } = {},
): Promise<void> {
  const next = () => page.getByRole("button", { name: "Continue" }).click();
  await page.goto("/sign-up?type=parent");
  await next();
  await page.getByLabel("Preferred name").fill("Sam");
  await next();
  await page.getByLabel("Postcode").fill("m202rn");
  await page.getByRole("button", { name: "Find my town" }).click();
  await page.getByLabel("Town or village").selectOption("Didsbury");
  await next();
  for (const box of await page.getByRole("checkbox").all()) await box.click();
  await next();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Repeat password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  if (!finish) return;
  await expect(
    page.getByRole("heading", { name: "Check your email" }),
  ).toBeVisible();
}

export async function verifyAndSignIn(page: Page, email: string) {
  await page.goto(await emailLink(email, "Please verify"));
  await page.getByRole("main").getByRole("link", { name: "Sign in" }).click();
  await signIn(page, email, password);
  await expect(page).toHaveURL("/dashboard");
}

export async function signIn(page: Page, email: string, secret: string) {
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(secret);
  await page.getByRole("button", { name: "Sign in" }).click();
}
