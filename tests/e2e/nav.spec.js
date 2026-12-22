import { test, expect } from "@playwright/test";

// The menus share one panel under the bar: pointing at a label opens it, pointing at
// another swaps the links inside it, and Escape closes it and hands focus back to the
// label. (Clicking a label goes to the first page of its section.)
test("menus open, swap and close in one panel", async ({ page }) => {
  await page.goto("/about");
  const panel = page.locator("#site-flyout");
  const learn = page.getByRole("button", { name: "Learn", exact: true });
  const about = page.getByRole("button", { name: "About" });

  await expect(panel).toHaveAttribute("data-open", "false");
  await learn.hover();
  await expect(learn).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toHaveAttribute("data-open", "true");
  await expect(panel.getByRole("link", { name: "Getting Started" })).toBeVisible();

  await about.hover();
  await expect(about).toHaveAttribute("aria-expanded", "true");
  await expect(learn).toHaveAttribute("aria-expanded", "false");
  await expect(panel.getByRole("link", { name: "Team" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(panel).toHaveAttribute("data-open", "false");
  await expect(about).toBeFocused();
});

test("a narrow screen gets a sheet of the sections, then of one section's pages", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 860 });
  await page.goto("/about");
  await page.getByRole("button", { name: "Menu" }).click();
  const panel = page.locator("#site-flyout");
  await expect(panel).toHaveAttribute("data-open", "true");
  // The sheet lists the sections; choosing one shows its pages.
  await panel.getByRole("button", { name: "Explore", exact: true }).click();
  await expect(panel.getByRole("link", { name: "Globe", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveAttribute("data-open", "false");
});

// The panel floats under the label it belongs to, wherever that is in the bar.
test("a menu opens under its own label", async ({ page }) => {
  await page.goto("/about");
  const panel = page.locator("#site-flyout");
  for (const name of ["Learn", "Contribute", "About", "Support"]) {
    const label = page.getByRole("button", { name, exact: true });
    await label.hover();
    await expect(label).toHaveAttribute("aria-expanded", "true");
    await expect.poll(async () => Math.abs((await panel.boundingBox()).x - (await label.boundingBox()).x)).toBeLessThan(12);
  }
  await page.mouse.move(700, 800);
  await expect(panel).toHaveAttribute("data-open", "false");
});

test("the arrow keys reach a menu's links", async ({ page }) => {
  await page.goto("/about");
  const panel = page.locator("#site-flyout");
  const about = page.getByRole("button", { name: "About", exact: true });
  await about.focus();
  await expect(panel).toHaveAttribute("data-open", "true");
  await page.keyboard.press("ArrowDown");
  await expect(panel.getByRole("link", { name: "Overview" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(panel.getByRole("link", { name: "Team" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(about).toBeFocused();
});

// The panel hangs clear of the bar, and a slow pointer can still cross the gap to it.
test("the pointer can cross slowly from a label to its panel", async ({ page }) => {
  await page.goto("/about");
  const panel = page.locator("#site-flyout");
  const label = page.getByRole("button", { name: "News" });
  await label.hover();
  await expect(panel).toHaveCSS("opacity", "1");
  const from = await label.boundingBox(), to = await panel.boundingBox();
  const bar = await page.locator(".site-header").boundingBox();
  expect(to.y).toBeGreaterThan(bar.y + bar.height);
  const x = from.x + from.width / 2;
  await page.mouse.move(x, (from.y + from.height + to.y) / 2);
  await page.waitForTimeout(400); // Longer than the menu waits before closing.
  await expect(panel).toHaveAttribute("data-open", "true");
  await page.mouse.move(x, to.y + 20);
  await page.waitForTimeout(400);
  await expect(panel).toHaveAttribute("data-open", "true");
});

// Only the space between a label and its own panel holds the menu open, not the whole bar.
test("the menu closes when the pointer drops below another label", async ({ page }) => {
  await page.goto("/about");
  const panel = page.locator("#site-flyout");
  await page.getByRole("button", { name: "News" }).hover();
  await expect(panel).toHaveCSS("opacity", "1");
  const to = await panel.boundingBox();
  await page.mouse.move(to.x + to.width + 40, to.y - 4);
  await expect(panel).toHaveAttribute("data-open", "false");
});
