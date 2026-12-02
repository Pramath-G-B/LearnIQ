import { test, expect } from "@playwright/test";

const DEMO_PLAN = [
  {
    mode: "correct",
    answer:
      "TCP congestion control dynamically adjusts the sender's congestion window (cwnd) using Additive Increase Multiplicative Decrease (AIMD): it linearly increases cwnd during congestion avoidance to probe available bandwidth and cuts cwnd multiplicatively upon packet loss or duplicate ACKs to relieve network congestion.",
  },
  {
    mode: "correct",
    answer:
      "Slow start exponentially doubles the congestion window every round-trip time (RTT) until it reaches the slow-start threshold (ssthresh) or detects packet loss, allowing a new TCP connection to quickly discover available network capacity.",
  },
  {
    mode: "wrong_with_followup",
    answer:
      "Flow control slows down the network routers when packets are dropped in the core of the internet.",
    followUpAnswer:
      "Flow control protects a slow receiver from being overwhelmed by a fast sender using the receiver's advertised window (rwnd) in TCP acknowledgments, whereas congestion control prevents overloading intermediate network links and routers.",
  },
  {
    mode: "wrong_with_followup",
    answer:
      "Stop-and-wait sends many packets back-to-back without waiting for any acknowledgments so bandwidth is always 100% utilized.",
    followUpAnswer:
      "Stop-and-wait transmits only one frame at a time and waits for its ACK before sending the next frame, which causes low link utilization on high bandwidth-delay product links compared to sliding window protocols like Go-Back-N or Selective Repeat.",
  },
];

test("Demo walkthrough: mixed correct, follow-up remediation, and skipped questions -> stops at results", async ({
  page,
}) => {
  test.setTimeout(300_000);

  await page.goto("http://localhost:5173");
  await page.pause();
  const startButton = page.getByRole("button", { name: /start/i });
  await expect(startButton).toBeEnabled({ timeout: 15_000 });
  await startButton.click();
  await page.pause();
  const progressText = await page.getByText(/Question 1 of \d+/).textContent();
  const totalQuestions = Number(progressText?.match(/of (\d+)/)?.[1] ?? 6);

  for (let i = 0; i < totalQuestions; i++) {
    await expect(page.getByText(`Question ${i + 1} of ${totalQuestions}`)).toBeVisible();
    await page.pause();

    const plan = DEMO_PLAN[i];

    if (!plan) {
      const skipBtn = page.getByRole("button", {
        name: /^(Skip question|Skip and see results)$/i,
      });
      await skipBtn.scrollIntoViewIfNeeded();
      await skipBtn.click();
      continue;
    }

    const firstTextarea = page.locator("textarea").first();
    await firstTextarea.scrollIntoViewIfNeeded();
    await firstTextarea.fill(plan.answer);
    await page.pause();
    const submitFirstBtn = page.getByRole("button", { name: /submit/i }).first();
    await submitFirstBtn.scrollIntoViewIfNeeded();
    await expect(submitFirstBtn).toBeEnabled({ timeout: 10_000 });
    await submitFirstBtn.click();
    await page.pause();

    await expect(page.getByText("First attempt")).toBeVisible({ timeout: 90_000 });

    if (plan.mode === "wrong_with_followup") {
      const textareas = page.locator("textarea");
      await expect(textareas).toHaveCount(2, { timeout: 15_000 });

      const followUpTextarea = textareas.nth(1);
      await followUpTextarea.scrollIntoViewIfNeeded();
      await followUpTextarea.fill(plan.followUpAnswer);
      const followUpSubmitBtn = page.getByRole("button", { name: /submit/i }).last();
      await followUpSubmitBtn.scrollIntoViewIfNeeded();
      await expect(followUpSubmitBtn).toBeEnabled({ timeout: 10_000 });
      await page.pause();
      await followUpSubmitBtn.click();
      await page.pause();
      await expect(page.getByText("Follow-up attempt")).toBeVisible({ timeout: 90_000 });
    }

    const advanceBtn = page.getByRole("button", {
      name: /^(Next question|See results|Skip question|Skip and see results)$/i,
    });
    await advanceBtn.scrollIntoViewIfNeeded();
    await advanceBtn.click();
  }

  await expect(page.getByRole("heading", { name: "Your results" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByText("Session Attempt & Mistake Breakdown")).toBeVisible();

  await page.pause();
});