import { expect, test } from "@playwright/test";

test("switches across topics and reaches results screen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /start assessment/i }).click();

  // Switch to Flow Control -> Q2
  await page.getByRole("button", { name: "Flow Control", exact: true }).click();
  await page.getByRole("button", { name: "Q2", exact: true }).click();

  // Submit a short answer on Flow Control Q2
  await page.getByLabel("Your answer").fill("Receiver window limits sender.");
  await page.getByRole("button", { name: /submit answer/i }).click();
  await expect(page.getByText("First attempt")).toBeVisible();

  // Advance to the final question (Question 6 of 6) and open results
  for (let i = 0; i < 6; i += 1) {
    const seeResults = page.getByRole("button", { name: /^see results$/i });
    const skipToResults = page.getByRole("button", { name: /^skip and see results$/i });

    if (await seeResults.isVisible().catch(() => false)) {
      await seeResults.click();
      break;
    }
    if (await skipToResults.isVisible().catch(() => false)) {
      await skipToResults.click();
      break;
    }

    const nextBtn = page.getByRole("button", { name: /^next question$/i });
    const skipBtn = page.getByRole("button", { name: /^skip question$/i });
    if (await nextBtn.isVisible().catch(() => false)) {
      await nextBtn.click();
    } else {
      await skipBtn.click();
    }
  }

  await expect(page.getByRole("heading", { name: /your results/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /back to start/i })).toBeVisible();
});