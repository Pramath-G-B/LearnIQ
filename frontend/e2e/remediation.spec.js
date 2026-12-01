import { expect, test } from "@playwright/test";

test("triggers follow-up box on incomplete answer and submits retry", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Mock data")).toHaveCount(0);

  await page.getByRole("button", { name: /start assessment/i }).click();
  await expect(page.getByText("Question 1 of 6")).toBeVisible();

  await page.getByLabel("Your answer").fill("AIMD changes window size.");
  await page.getByRole("button", { name: /submit answer/i }).click();

  await expect(page.getByText("First attempt")).toBeVisible();
  const retryBox = page.getByLabel("Your follow-up answer");
  await expect(retryBox).toBeVisible();

  await retryBox.fill(
    "During congestion avoidance, TCP adds roughly one MSS per RTT until packet loss occurs, then multiplicatively decreases the congestion window."
  );
  await page.getByRole("button", { name: /submit follow-up/i }).click();

  await expect(page.getByText("Follow-up attempt")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mastery" })).toBeVisible();
});