import { expect } from "@playwright/test";
import sharp from "sharp";
import { checkPage, runSql, signInAs, test } from "./helpers";

test("a tutor adds, changes and deletes a qualification", async ({ page }) => {
  const email = await signInAs(page, "tutor");
  await page.goto("/member/profile");
  const main = page.getByRole("main");
  await expect(main).toContainText("No qualifications entered.");
  await page.getByRole("link", { name: "Add Qualifications" }).click();
  await expect(page).toHaveURL(/\/profile\/qualifications\/add$/);
  const heading = page.getByRole("heading", { name: /^Step \d of 3/ });
  const next = page.getByRole("button", { name: /^Next/ });

  // Step 1: the certificate.
  await next.click();
  await expect(page.getByText("Please choose your certificate.")).toBeVisible();
  const picker = page.locator("#certificate");
  await picker.setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("hello"),
  });
  await expect(page.getByText(/Please choose a JPG/)).toBeVisible();
  await picker.setInputFiles({
    name: "degree.png",
    mimeType: "image/png",
    buffer: await sharp({
      create: { width: 600, height: 400, channels: 3, background: "#1fa7a0" },
    })
      .png()
      .toBuffer(),
  });
  await expect(
    page.getByRole("img", { name: "Your certificate" }),
  ).toBeVisible();
  await checkPage(page);
  await next.click();

  // Step 2: the details.
  await expect(heading).toHaveText("Step 2 of 3: Qualification details");
  await expect(heading).toBeFocused();
  await next.click();
  const level = page.getByLabel("Level", { exact: true });
  const year = page.getByRole("combobox", { name: "Year awarded" });
  await expect(level).toHaveAccessibleDescription(/between 2 and 25/);
  await expect(year).toHaveAccessibleDescription(/select the year/);
  await checkPage(page);
  await page.getByLabel(/Qualification name/).fill("BSc Mathematics");
  await page.getByLabel("Institute or awarding body").fill("Anytown College");
  await level.fill("Degree");
  await year.click();
  await page.getByRole("option", { name: "2010" }).click();
  await next.click();

  // Step 3: the subjects.
  await expect(heading).toHaveText("Step 3 of 3: Subjects");
  await page.getByLabel("Subject 1", { exact: true }).fill("Maths");
  await page.getByLabel("Grade 1").fill("2:1");
  await page.getByRole("button", { name: "Add another subject" }).click();
  await page.getByLabel("Subject 2", { exact: true }).fill("Art");
  const save = page.getByRole("button", { name: "Save Qualification" });
  await save.click();
  await expect(page.getByLabel("Grade 2")).toHaveAccessibleDescription(
    /Grade must be/,
  );
  await checkPage(page);
  await page.getByRole("button", { name: "Remove subject 2" }).click();
  await save.click();

  await expect(page).toHaveURL(/\/profile$/);
  await expect(main).toContainText("Anytown College");
  await expect(main).toContainText("Maths: 2:1");
  await expect(main).toContainText("Pending verification");
  await expect(main).toContainText("20%");

  await runSql(
    `UPDATE qualifications SET note = 'The photo is blurred'
     WHERE user_id = (SELECT id FROM "user" WHERE email = $1)`,
    [email],
  );
  await page.reload();
  await expect(main).toContainText("The photo is blurred");
  await checkPage(page);

  // Changing only the details keeps the certificate.
  await page.getByRole("link", { name: /^Edit BSc Mathematics/ }).click();
  await expect(main).toContainText("The photo is blurred");
  const certificate = page.getByRole("img", { name: "Your certificate" });
  await expect
    .poll(() =>
      certificate.evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBe(600);
  await next.click();
  await expect(level).toHaveValue("Degree");
  await page.getByLabel(/Qualification name/).fill("BSc Statistics");
  await page.getByRole("button", { name: "Back to Profile" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(main).toContainText("BSc Statistics");
  await expect(main).toContainText("Pending verification");
  await expect(main).not.toContainText("The photo is blurred");

  await page.getByRole("button", { name: /^Delete BSc Statistics/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await checkPage(page);
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(main).toContainText("No qualifications entered.");
  await expect(main).toContainText("0%");
});

test("only tutors reach the qualification pages", async ({ page }) => {
  await signInAs(page, "parent");
  await page.goto("/member/someone-else/profile/qualifications/add");
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole("main")).not.toContainText("Qualifications");
});
