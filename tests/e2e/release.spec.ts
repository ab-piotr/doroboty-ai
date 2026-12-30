import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const notice = "Oferty i osoby są fikcyjne. Nie wpisuj prawdziwych danych.";

for (const width of [1280, 390, 320]) {
  test(`every screen says the offers are fictional at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const banner = page.getByRole("complementary", { name: "Informacja o prototypie" });
    const check = async (path: string) => {
      await page.goto(path);
      await expect(banner).toContainText(notice);
      await expect(banner).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      // Nothing, such as the fixed sidebar, may cover the text.
      expect(
        await banner.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return [box.left + 4, box.right - 4].every(
            (x) => document.elementFromPoint(x, box.top + box.height / 2) === element,
          );
        }),
      ).toBe(true);
    };
    for (const path of ["/#/", "/#/oferty", "/#/oferty/ai-product-manager", "/#/auth/sign-in"])
      await check(path);
    await page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const path of ["/#/app", "/#/aplikuj/ai-product-manager"]) await check(path);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
}

test("an unexpected render error explains itself and keeps saved data", async ({ page }) => {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: "Wejdź jako Anna Kowalska", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const saved = () => page.evaluate(() => localStorage.getItem("doroboty.prototype.v1"));
  const before = await saved();
  expect(before).toBeTruthy();
  // The public footer reads the year, so this breaks rendering until the flag is removed.
  await page.evaluate(() => sessionStorage.setItem("break-render", "1"));
  await page.addInitScript(() => {
    if (sessionStorage.getItem("break-render"))
      Date.prototype.getFullYear = () => {
        throw new Error("Simulated render failure");
      };
  });
  await page.goto("/#/oferty");
  await page.reload();
  const alert = page.getByRole("alert");
  await expect(alert.getByRole("heading", { name: "Coś poszło nie tak" })).toBeVisible();
  await expect(alert).not.toContainText("Simulated");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);
  await page.screenshot({ path: "artifacts/error-screen.png", fullPage: true });
  expect(await saved()).toBe(before);
  await page.evaluate(() => sessionStorage.removeItem("break-render"));
  await page.getByRole("button", { name: "Odśwież stronę", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Coś poszło nie tak" })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
