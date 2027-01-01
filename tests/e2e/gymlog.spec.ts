import { expect, test, type Page } from "@playwright/test";

async function startAsGuest(page: Page, mode: "demo" | "empty") {
  await page.goto("/");
  await page
    .getByRole("button", { name: mode === "demo" ? "Try the demo" : /empty log/ })
    .click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function startPlan(page: Page, name: string) {
  await page.goto("/plans");
  await page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name, exact: true }) })
    .getByRole("button", { name: "Start" })
    .click();
}

async function logSet(page: Page, exercise: string, weight: string, reps: string) {
  const card = page.getByRole("region", { name: exercise });
  await card.getByLabel("Weight (kg)").fill(weight);
  await card.getByLabel("Reps").fill(reps);
  await card.getByRole("button", { name: "Log set" }).click();
}

const rows = (page: Page, exercise: string) =>
  page.getByRole("region", { name: exercise }).locator("tbody tr");

test("a guest can run a plan and find it in history", async ({ page }) => {
  await startAsGuest(page, "empty");
  await startPlan(page, "Push");
  await expect(page).toHaveURL(/\/log$/);

  // Exercises appear in the order the plan lists them.
  await expect(page.locator("main section h2")).toHaveText([
    "Barbell Bench Press",
    "Incline Dumbbell Press",
    "Overhead Press",
    "Dumbbell Lateral Raise",
    "Cable Triceps Pushdown",
  ]);

  await expect(page.getByRole("button", { name: "Finish workout" })).toBeDisabled();
  await logSet(page, "Barbell Bench Press", "62.5", "8");
  await expect(rows(page, "Barbell Bench Press")).toHaveCount(1);

  await page.getByRole("button", { name: "Finish workout" }).click();
  await expect(page).toHaveURL(/\/history\/.+/);
  await expect(page.getByRole("heading", { name: "Push", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "62.5" })).toBeVisible();
});

test("the demo shows last time's numbers and flags a PR", async ({ page }) => {
  await startAsGuest(page, "demo");
  await startPlan(page, "Push");

  const bench = page.getByRole("region", { name: "Barbell Bench Press" });
  await expect(bench.getByText(/Last time, .+ ago/)).toBeVisible();

  // Blank fields repeat last time's set, which is not a PR.
  await bench.getByRole("button", { name: "Log set" }).click();
  await expect(rows(page, "Barbell Bench Press")).toHaveCount(1);
  await expect(bench.getByText("PR", { exact: true })).toHaveCount(0);

  await logSet(page, "Barbell Bench Press", "100", "5");
  await expect(bench.getByText("PR", { exact: true })).toHaveCount(1);
});

test("starting a plan never silently merges into an open workout", async ({
  page,
}) => {
  await startAsGuest(page, "empty");
  await startPlan(page, "Push");
  await expect(page).toHaveURL(/\/log$/);

  await startPlan(page, "Legs");
  await expect(
    page.getByRole("heading", { name: "Workout in progress" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Discard it and start the plan" }).click();

  await expect(page).toHaveURL(/\/log$/);
  await expect(page.getByRole("heading", { name: "Legs" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Back Squat" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Overhead Press" })).toHaveCount(0);
});

test("a workout can be discarded", async ({ page }) => {
  await startAsGuest(page, "empty");
  await startPlan(page, "Pull");
  await page.getByRole("button", { name: "Discard workout" }).click();
  await page.getByRole("button", { name: "Yes, discard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("button", { name: "Start empty workout" })).toBeVisible();
});

test("failed saves are reported and recover", async ({ page, context }) => {
  await startAsGuest(page, "empty");
  await startPlan(page, "Push");
  await logSet(page, "Overhead Press", "40", "8");
  await expect(rows(page, "Overhead Press")).toHaveCount(1);

  await context.setOffline(true);
  await page.getByRole("button", { name: "Delete set 1" }).click();
  await expect(page.getByText(/That set was not deleted/)).toBeVisible();
  await expect(rows(page, "Overhead Press")).toHaveCount(1);

  await page.getByRole("button", { name: "Finish workout" }).click();
  await expect(page.getByText(/Could not finish the workout/)).toBeVisible();

  await context.setOffline(false);
  await page.getByRole("button", { name: "Finish workout" }).click();
  await expect(page).toHaveURL(/\/history\/.+/);
});

test("times are shown in the user's zone, not the server's", async ({ page }) => {
  await startAsGuest(page, "empty");
  await startPlan(page, "Push");

  const toronto = (offset: number) =>
    new Date(Date.now() - offset).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "America/Toronto",
    });
  const text = await page.getByText(/Started at/).innerText();
  const shown = text.replace("Started at ", "").replace(/\s/g, " ");
  expect([0, 60_000].map((ms) => toronto(ms).replace(/\s/g, " "))).toContain(shown);
});

test("a guest can keep their data by creating an account", async ({ page }) => {
  await startAsGuest(page, "demo");
  await page.goto("/guest/upgrade");
  await page.getByLabel("Name").fill("Test Lifter");
  await page.getByLabel("Email").fill(`lifter-${Date.now()}@example.com`);
  await page.getByLabel("Password").fill("correct-horse");
  await page.getByRole("button", { name: /keep my data/ }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("Test Lifter")).toBeVisible();
  await page.goto("/history");
  await expect(page.getByText("18 completed workouts")).toBeVisible();
});

test("one user cannot open another user's workout", async ({ page, browser }) => {
  await startAsGuest(page, "demo");
  await page.goto("/history");
  const href = await page.locator('a[href^="/history/"]').first().getAttribute("href");

  const other = await browser.newContext();
  const stranger = await other.newPage();
  await startAsGuest(stranger, "empty");
  await stranger.goto(href!);
  await expect(stranger.getByRole("heading", { name: "Not found" })).toBeVisible();
  await other.close();
});

for (const [device, width, height] of [
  ["phone", 360, 740],
  ["tablet", 820, 1180],
  ["desktop", 1440, 900],
] as const) {
  test(`every screen fits a ${device}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await startAsGuest(page, "demo");
    await startPlan(page, "Push");
    await expect(page).toHaveURL(/\/log$/);

    for (const path of ["/dashboard", "/log", "/plans", "/history", "/progress"]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
    }

    // The nav is a sidebar on desktop and a bottom bar everywhere else.
    const nav = (await page.getByRole("navigation", { name: "Main" }).boundingBox())!;
    expect(nav.height > nav.width).toBe(device === "desktop");
  });
}

// A root loading.tsx once left about a third of these clicks stuck on the old
// page, so this repeats them instead of trying once.
test("links between pages always open", async ({ page }) => {
  await startAsGuest(page, "demo");
  const nav = page.getByRole("navigation", { name: "Main" });

  for (let round = 0; round < 8; round++) {
    await page.goto("/history");
    await page.locator('a[href^="/history/"]').first().click();
    await expect(page).toHaveURL(/\/history\/.+/);
    await nav.getByRole("link", { name: "Progress" }).click();
    await expect(page).toHaveURL(/\/progress$/);
    await nav.getByRole("link", { name: "Plans" }).click();
    await expect(page).toHaveURL(/\/plans$/);
  }
});
