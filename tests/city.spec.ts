import { test, expect } from "@playwright/test";
test("explore a city and export a real frame", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await btn("Explore demo").click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.waitForTimeout(1800);
  await page.mouse.click(640, 370);
  await expect(page.locator("aside h2")).toBeVisible();
  await btn("Close").click();
  await btn("Repositories").click();
  await page.getByPlaceholder("Find repository").fill("tid");
  await btn("tidepool").click();
  await expect(page.locator("aside h2")).toHaveText("tidepool");
  await btn("Time machine").click();
  await page.getByRole("slider").press("Home");
  await expect(page.locator("aside")).toContainText("2019 · 6");
  await btn("Camera").click();
  await btn("Drive").click();
  await page.keyboard.down("w");
  await page.waitForTimeout(650);
  await page.keyboard.up("w");
  await expect(page.locator(".map")).toBeVisible();
  await btn("Reset camera").click();
  await btn("Theme").click();
  await btn("Daylight").click();
  await expect(page.locator("main")).toHaveClass(/t2/);
  await btn("Studio").click();
  const dl = page.waitForEvent("download");
  await btn("Poster PNG").click();
  expect((await dl).suggestedFilename()).toBe("CodeCity.png");
  expect(errors).toEqual([]);
});
test("mobile input and quota message", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/users/test", (route) =>
    route.fulfill({ status: 429 }),
  );
  await page.goto("/");
  await page.getByPlaceholder("GitHub username").fill("test");
  await page.getByText("Generate my city").click();
  await expect(page.getByRole("status")).toContainText("limit");
  await page.getByText("Explore demo").click();
  const box = await page.locator(".toolbar").boundingBox();
  expect(box!.width).toBeLessThanOrEqual(390);
});
test("join and leave a shared driving session", async ({ page }) => {
  await page.goto("/?demo=1");
  await page.getByRole("button", { name: "Camera", exact: true }).click();
  const packet = page.waitForResponse((r) => r.url().endsWith("/api/drive"));
  await page.getByText("Drive together", { exact: true }).click();
  expect((await packet).status()).toBe(200);
  await expect(page.locator(".hint")).toContainText("Shared");
  await page.keyboard.press("0");
  await expect(page.locator(".map")).toHaveCount(0);
});
test("compare, tour and illustrate verified fixture activity", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/users/fixture**", (route) =>
    route.fulfill({
      json: route.request().url().includes("/repos")
        ? [
            {
              id: 50001,
              name: "harbour",
              size: 5000,
              language: "Go",
              created_at: "2024-01-02",
              stargazers_count: 4,
              forks_count: 3,
              open_issues_count: 1,
            },
          ]
        : { login: "fixture", public_repos: 1 },
    }),
  );
  await page.route("**/api/repos/fixture/harbour/releases", (route) =>
    route.fulfill({ json: [{ tag_name: "v1", published_at: "2026-05-01" }] }),
  );
  await page.goto("/?demo=1");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await btn("Time machine").click();
  await btn("Play").click();
  await expect(page.locator("aside h3").first()).toContainText("2020");
  await btn("Compare").click();
  await page.getByPlaceholder("Second GitHub username").fill("fixture");
  await page.locator("aside .primary").click();
  await expect(page.locator("canvas")).toHaveCount(2);
  await expect(page.locator(".metrics")).toContainText("fixture");
  await page.goto("/city/fixture");
  await page.locator(".profile").click();
  await page.getByText("Tour top projects by stars").click();
  await btn("releases").click();
  await expect(page.locator("pre")).toContainText("Fireworks for v1");
  await page.waitForTimeout(800);
  expect(errors).toEqual([]);
});
