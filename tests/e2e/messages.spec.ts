import { expect, type Page } from "@playwright/test";
import { activityCenter, checkPage, signInAs, test } from "./helpers";

const inbox = (page: Page) => page.getByRole("region", { name: "Inbox" });
const log = (page: Page) => page.getByRole("log");

test("a parent and a tutor talk to each other live", async ({
  page: tutor,
  browser,
}, { project }) => {
  test.slow();
  const isPhone = project.name === "phone";
  await signInAs(tutor, "tutor");
  const tutorId = new URL(tutor.url()).pathname.split("/")[2];
  await tutor
    .getByRole("main")
    .getByRole("link", { name: "Messages", exact: true })
    .click();
  await expect(tutor).toHaveURL(/\/member\/messages$/);
  await expect(inbox(tutor)).toContainText("No conversations yet.");
  await checkPage(tutor);

  const context = await browser.newContext({
    viewport: tutor.viewportSize(),
  });
  const parent = await context.newPage();
  await signInAs(parent, "parent");
  await parent.goto(`/members/${tutorId}`);
  await parent.getByRole("button", { name: "Message Sam" }).click();
  const box = parent.getByRole("dialog");
  await expect(
    box.getByRole("button", { name: "Send enquiry" }),
  ).toBeDisabled();
  await box.getByLabel("Message").fill("Hi");
  await box.getByRole("button", { name: "Send enquiry" }).click();
  await expect(box.getByRole("alert")).toContainText("at least 10 characters");
  await checkPage(parent);
  await box.getByLabel("Message").fill("Can you help with fractions?");
  await box.getByRole("button", { name: "Send enquiry" }).click();
  await expect(box).toContainText("Message sent to the tutor.");
  await box.getByRole("link", { name: "View conversation" }).click();
  await expect(log(parent)).toContainText("Can you help with fractions?");
  await expect(log(parent).getByText("Sent", { exact: true })).toBeAttached();

  // The tutor never reloads the page.
  let loads = 0;
  tutor.on("load", () => loads++);
  const first = inbox(tutor).getByRole("link", { name: /fractions/ });
  await expect(first).toContainText("1 unread");
  const icon = tutor.getByRole("link", { name: /^Open messages/ });
  if (!isPhone) {
    await expect(icon).toHaveAccessibleName("Open messages. 1 unread.");
  }
  await checkPage(tutor);
  await first.click();
  await expect(log(tutor)).toContainText("Can you help with fractions?");
  await expect(inbox(tutor)).toBeVisible({ visible: !isPhone });
  if (!isPhone) await expect(icon).toHaveAccessibleName("Open messages");
  await expect(log(parent).getByText("Seen", { exact: true })).toBeAttached();

  const reply = tutor.getByLabel("Your message");
  await reply.fill("Yes! See https://example.com/fractions.");
  await tutor.getByRole("button", { name: "Send message" }).click();
  await expect(reply).toHaveValue("");
  await expect(log(parent)).toContainText("Yes! See");
  await expect(
    log(parent).getByRole("link", { name: "https://example.com/fractions" }),
  ).toHaveAttribute("href", "https://example.com/fractions");
  await expect(log(tutor).getByText("Seen", { exact: true })).toBeAttached();
  expect(loads).toBe(0);
  await checkPage(tutor);
  await checkPage(parent);

  await tutor.getByRole("button", { name: "Delete thread" }).click();
  await checkPage(tutor);
  await tutor.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(tutor.getByText("Conversation deleted.")).toBeVisible();
  await expect(tutor).toHaveURL(/\/member\/messages$/);
  await expect(inbox(tutor)).toContainText("No conversations yet.");
  await parent.reload();
  await expect(log(parent)).toContainText("Yes! See");
  await parent.getByRole("link", { name: "Back to Activity Center" }).click();
  await expect(parent).toHaveURL(activityCenter);
  await context.close();
});

test("visitors are asked to sign in, and bad addresses show the inbox", async ({
  page,
}) => {
  await page.goto("/member/messages");
  await expect(page).toHaveURL(/\/sign-in\?next=\/member\/messages$/);
  await signInAs(page, "parent");
  for (const thread of ["nonsense", "3f0f5b0e-6c1e-4a57-9a53-0d6f3c1f2b11"]) {
    await page.goto(`/member/messages?thread=${thread}`);
    await expect(inbox(page)).toContainText("No conversations yet.");
  }
});
