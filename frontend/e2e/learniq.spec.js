import { expect, test } from "@playwright/test";

test("full assessment and remediation loop", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Mock data")).toHaveCount(0);

  await page.getByRole("button", { name: /start assessment/i }).click();

  await page
    .getByLabel("Your answer")
    .fill(
      "Congestion window grows exponentially in slow start and linearly in congestion avoidance, then drops on packet loss."
    );
  await page.getByRole("button", { name: /submit answer/i }).click();
  await expect(page.getByText("First attempt")).toBeVisible();

  const followUpBox = page.getByLabel("Your follow-up answer");
  if (await followUpBox.isVisible().catch(() => false)) {
    await followUpBox.fill(
      "Slow start doubles cwnd per RTT until ssthresh; congestion avoidance adds roughly 1 MSS per RTT; timeout resets cwnd to 1 MSS."
    );
    await page.getByRole("button", { name: /submit follow-up/i }).click();
    await expect(page.getByText("Follow-up attempt")).toBeVisible();
  }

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
});