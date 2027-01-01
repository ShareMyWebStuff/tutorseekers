import { execFileSync } from "node:child_process";
import { expect } from "@playwright/test";
import { testDatabaseUrl } from "../db/test-url";
import {
  checkPage,
  newEmail,
  signUpParent,
  test,
  verifyAndSignIn,
} from "./helpers";

/** Sends one the way Dave would, from outside the running site. */
function sendTest(email: string) {
  const url = testDatabaseUrl();
  url.pathname = "/tutorseekers_e2e";
  execFileSync("npx", ["tsx", "scripts/send-test-notification.ts", email], {
    env: {
      ...process.env,
      APP_ENV: "local",
      APP_URL: "http://localhost:3100",
      DATABASE_URL: url.href,
      BETTER_AUTH_SECRET: "only-for-tests-0123456789-0123456789",
      SOKETI_APP_ID: "tutorseekers",
      SOKETI_APP_KEY: "local-key",
      SOKETI_APP_SECRET: "local-secret",
      SOKETI_URL: "http://localhost:6001",
      SOKETI_PUBLIC_URL: "http://localhost:6001",
    },
  });
}

test("a notification appears at once, without reloading the page", async ({
  page,
}, { project }) => {
  test.skip(project.name === "phone", "The icons are not in the phone menu.");
  const email = newEmail();
  await signUpParent(page, email);

  // Soketi confirms once the page may listen to this person's channel.
  const listening = new Promise<void>((done) =>
    page.on("websocket", (socket) =>
      socket.on("framereceived", ({ payload }) => {
        if (String(payload).includes("subscription_succeeded")) done();
      }),
    ),
  );
  await verifyAndSignIn(page, email);
  await listening;
  const icon = page.getByRole("link", { name: /^Open messages/ });
  await expect(icon).toHaveAccessibleName("Open messages");
  let loads = 0;
  page.on("load", () => loads++);

  sendTest(email);
  await expect(icon).toHaveAccessibleName("Open messages. 1 unread.");
  await icon.hover();
  await expect(page.getByText("Test notification")).toBeVisible();
  await checkPage(page);

  sendTest(email);
  await expect(icon).toHaveAccessibleName("Open messages. 2 unread.");
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(icon).toHaveAccessibleName("Open messages");
  // The menu got shorter, so the mouse may no longer be over it.
  await icon.hover();
  await expect(page.getByText("No unread messages.")).toBeVisible();
  expect(loads).toBe(0);
});
