import { expect, type Page } from "@playwright/test";
import sharp from "sharp";
import { addDays, ukToday } from "@/lib/availability";
import {
  activityCenter,
  checkPage,
  password,
  runSql,
  signIn,
  signInAs,
  test,
} from "./helpers";

const picture = (background: string) =>
  sharp({ create: { width: 600, height: 400, channels: 3, background } })
    .png()
    .toBuffer();

/** Other tests add things to check at the same time, so this looks for ours. */
async function findWaiting(page: Page, words: string) {
  const main = page.getByRole("main");
  const next = main.getByRole("button", { name: "Next" });
  await expect(main.getByText(/^\d+ of \d+$/)).toBeVisible();
  while (!(await main.getByText(words).isVisible())) await next.click();
}

test("a tutor adds a DBS certificate, and an admin checks it and their title", async ({
  page,
  browser,
}) => {
  const email = await signInAs(page, "tutor");
  const main = page.getByRole("main");
  const number = String(Date.now()).slice(-12).padStart(12, "0");
  const title = `Maths tutor ${number}`;

  await page.getByRole("link", { name: "Get verified" }).click();
  await expect(page).toHaveURL(/\/verification$/);
  await checkPage(page);
  await page.getByRole("link", { name: "Add DBS certificate" }).click();
  await expect(page).toHaveURL(/\/verification\/dbs\/add$/);

  await page.getByRole("button", { name: "Upload" }).click();
  const numberBox = page.getByLabel("DBS number");
  await expect(numberBox).toHaveAccessibleDescription(/exactly 12 digits/);
  await numberBox.fill(number);
  await page.getByLabel("Issue date").fill(addDays(ukToday(), -40));
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(main).toContainText("Please choose your certificate.");
  await page.locator("#files").setInputFiles([
    { name: "1.png", mimeType: "image/png", buffer: await picture("teal") },
    { name: "2.png", mimeType: "image/png", buffer: await picture("navy") },
  ]);
  await expect(page.getByRole("button", { name: /^Remove/ })).toHaveCount(2);
  await checkPage(page);
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page).toHaveURL(/\/verification\/dbs$/);
  await expect(main).toContainText(`DBS number ${number}`);
  await expect(main).toContainText("Pending verification");
  await expect(page.getByRole("link", { name: /^Open page/ })).toHaveCount(2);
  await checkPage(page);

  await page.goto("/member/profile");
  await page.getByRole("link", { name: "Edit profile details" }).click();
  await page.getByLabel("Profile Title").fill(title);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(main).toContainText("Pending verification");

  // The admin, in another browser.
  const context = await browser.newContext({
    ...test.info().project.use,
    extraHTTPHeaders: {
      "x-real-ip": `10.9.8.${Math.floor(Math.random() * 255)}`,
    },
  });
  const adminPage = await context.newPage();
  await signInAs(adminPage, "admin");
  const adminMain = adminPage.getByRole("main");
  await adminPage.getByRole("link", { name: /^Verify DBS/ }).click();
  await expect(adminPage).toHaveURL(/\/admin\/verify\/dbs$/);
  await findWaiting(adminPage, number);
  const scan = adminPage.getByRole("img", { name: /^File 1/ });
  await expect
    .poll(() => scan.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(600);
  const sendBack = adminPage.getByRole("button", { name: "Send back" });
  const approve = adminPage.getByRole("button", { name: "Approve" });
  await expect(sendBack).toBeDisabled();
  await checkPage(adminPage);
  await approve.click();
  await expect(adminMain).toContainText("Approved.");
  await expect(adminMain.getByText(number)).toHaveCount(0);

  await adminPage.goto("/admin/verify/title");
  await findWaiting(adminPage, title);
  await adminPage
    .getByLabel("What needs to change?")
    .fill("Leave out the number");
  await expect(approve).toBeDisabled();
  await checkPage(adminPage);
  await sendBack.click();
  await expect(adminMain).toContainText("Sent back with your note.");
  await expect(adminMain.getByText(title)).toHaveCount(0);

  const about = `I have taught since ${number}`;
  await runSql(
    `INSERT INTO profile_about_changes (user_id, about_you, experience, submitted_at)
     SELECT id, $2, 'Ten years', now() FROM "user" WHERE email = $1`,
    [email, about],
  );
  await adminPage.goto("/admin/verify/about");
  await findWaiting(adminPage, about);
  await expect(adminPage.getByLabel(/^What needs to change in/)).toHaveCount(3);
  await checkPage(adminPage);
  await approve.click();
  await expect(adminMain).toContainText("Approved.");
  await context.close();

  // The tutor sees both answers.
  await page.goto("/member/profile");
  await expect(main).toContainText("Changes rejected");
  await expect(main).toContainText(about);
  await expect(
    main.locator("div", { has: page.getByText("DBS Verified") }).last(),
  ).toContainText("Yes");
  await page.goto("/member");
  await page.getByRole("link", { name: "Verification & Safety" }).click();
  await page.getByRole("link", { name: "View DBS certificate" }).click();
  await expect(main).toContainText("Verified");

  await page.getByRole("button", { name: /^Delete DBS number/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("stop saying");
  await checkPage(page);
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(main).toContainText("No DBS certificate uploaded.");

  // Only admins can check things, and only tutors can be verified.
  await page.goto("/admin/verify/dbs");
  await expect(page).toHaveURL(activityCenter);
  await runSql(`UPDATE "user" SET role = 'parent' WHERE email = $1`, [email]);
  await page.goto("/member/someone-else/verification/dbs");
  await expect(page).toHaveURL(activityCenter);
  await page.context().clearCookies();
  await page.goto("/admin/verify/dbs");
  await expect(page).toHaveURL(/\/sign-in/);
  await signIn(page, email, password);
  await expect(page).toHaveURL(activityCenter);
});
