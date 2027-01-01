import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import sharp from "sharp";
import { checkPage, runSql, signInAs, test } from "./helpers";

async function openProfile(page: Page) {
  await page.goto("/member/profile");
  await expect(
    page.getByRole("heading", { name: "My Profile", exact: true }),
  ).toBeVisible();
}

const approveAll = (email: string) =>
  runSql(
    `UPDATE profile_media SET approved_at = now()
     WHERE user_id = (SELECT id FROM "user" WHERE email = $1)`,
    [email],
  );

/** Resolves once the browser has really drawn the picture. */
const isDrawn = (page: Page, name: string) =>
  expect
    .poll(() =>
      page
        .getByRole("img", { name })
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);

test("a parent adds, shows and deletes a photo", async ({ page }) => {
  const email = await signInAs(page, "parent");
  await openProfile(page);
  await page.getByRole("link", { name: "Manage profile photo" }).click();
  await expect(
    page.getByText("You have 0 of 5 photos uploaded."),
  ).toBeVisible();
  await checkPage(page);
  await page.getByRole("link", { name: /Add a photo/ }).click();

  const picker = page.getByLabel(/Drag and drop a photo/);
  await picker.setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("hello"),
  });
  await expect(page.getByText(/Please choose a JPG/)).toBeVisible();
  const picture = (width: number, height: number) =>
    sharp({ create: { width, height, channels: 3, background: "#1fa7a0" } })
      .png()
      .toBuffer();
  await picker.setInputFiles({
    name: "small.png",
    mimeType: "image/png",
    buffer: await picture(100, 100),
  });
  await expect(page.getByText(/at least 256 by 256/)).toBeVisible();
  await picker.setInputFiles({
    name: "me.png",
    mimeType: "image/png",
    buffer: await picture(900, 600),
  });
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Rotate left" }).click();
  await checkPage(page);
  await page.getByRole("button", { name: "Upload" }).click();

  await expect(page.getByText(/Your photo is uploaded/)).toBeVisible();
  await expect(page.getByText("Awaiting admin verification")).toBeVisible();
  const choose = page.getByRole("button", { name: "Set as active: photo 1" });
  await expect(choose).toBeDisabled();
  await checkPage(page);

  await approveAll(email);
  await page.reload();
  await choose.click();
  await expect(page.getByText("Active photo")).toBeVisible();
  await page.getByRole("button", { name: "Open photo 1" }).click();
  await isDrawn(page, "Your profile photo");
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("link", { name: "Back to Profile" }).click();
  await isDrawn(page, "Your profile photo");
  await checkPage(page);

  await page.getByRole("link", { name: "Manage profile photo" }).click();
  await page.getByRole("button", { name: "Delete photo 1" }).click();
  await page.getByRole("button", { name: "Delete photo", exact: true }).click();
  await expect(
    page.getByText("You have 0 of 5 photos uploaded."),
  ).toBeVisible();

  // Only tutors have videos.
  await page.goto(page.url().replace("/photos", "/videos"));
  await expect(page).toHaveURL(/\/profile$/);
});

test("a tutor adds a video and plays it", async ({ page }) => {
  const email = await signInAs(page, "tutor");
  await openProfile(page);
  await page.getByRole("link", { name: "Manage introduction video" }).click();
  await page.getByRole("link", { name: /Add a video/ }).click();
  await checkPage(page);
  await page.getByLabel(/Drag and drop a video/).setInputFiles({
    name: "me.webm",
    mimeType: "video/webm",
    buffer: await readFile("tests/fixtures/located.webm"),
  });
  await expect(
    page.getByRole("heading", { name: "Preview your video" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText(/Your video is uploaded/)).toBeVisible();

  await page.getByRole("button", { name: "Open video 1" }).click();
  const video = page.getByRole("dialog").locator("video");
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState))
    .toBeGreaterThan(1);
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("link", { name: "Back to Profile" }).click();
  const row = page.getByRole("link", { name: /^Video introduction/ });
  await expect(row).toContainText("Being checked");
  await approveAll(email);
  await page.reload();
  await expect(row).toContainText("Complete");

  await runSql(
    `UPDATE profile_media SET approved_at = NULL, note = 'Too dark to see you.'
     WHERE user_id = (SELECT id FROM "user" WHERE email = $1)`,
    [email],
  );
  await page.reload();
  await expect(page.getByText(/Too dark to see you/)).toBeVisible();
  await checkPage(page);
});

test("a video over 10MB arrives in full", async ({ page }) => {
  await signInAs(page, "tutor");
  const video = await readFile("tests/fixtures/located.mp4");
  // Unused space at the end, which videos may have.
  const space = Buffer.alloc(30_000_000);
  space.writeUInt32BE(space.length, 0);
  space.write("free", 4);
  const answer = await page.request.post("/api/profile/upload/video", {
    headers: { "content-type": "video/mp4" },
    data: Buffer.concat([video, space]),
  });
  expect(answer.status()).toBe(200);
});
