import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function choose(page: Page, name: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}
const heading = (page: Page, name: string) =>
  expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
const applications = "Zobacz aplikacje (60) na ofertę AI Product Manager";

test("a recruiter reaches one offer's applications and returns to own offers", async ({ page }) => {
  await choose(page, "Karolina Wiśniewska");
  await page.goto("/#/app/oferty");
  const card = page.getByRole("article").filter({ hasText: "AI Product Manager" });
  await card.getByRole("link", { name: applications, exact: true }).click();
  await heading(page, "Kandydaci: AI Product Manager");
  await expect(page.locator(".candidate-row")).toHaveCount(60);
  await page.getByRole("link", { name: "Beata Kruk", exact: true }).click();
  await heading(page, "Beata Kruk");
  await page.getByRole("link", { name: "Kandydaci", exact: true }).last().click();
  await heading(page, "Kandydaci: AI Product Manager");
  await page.getByRole("link", { name: "Pokaż wszystkich kandydatów", exact: true }).click();
  await heading(page, "Kandydaci");

  await page.goto("/#/app/oferty");
  await card.getByRole("link", { name: "Zobacz ofertę", exact: true }).click();
  await heading(page, "AI Product Manager");
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);
  await page.getByRole("link", { name: applications, exact: true }).click();
  await heading(page, "Kandydaci: AI Product Manager");
  await page.goBack();
  await page.getByRole("link", { name: "Wróć do moich ofert", exact: true }).click();
  await heading(page, "Moje oferty");

  await card.getByRole("link", { name: "AI Product Manager", exact: true }).click();
  await heading(page, "Edytuj ofertę");
  await expect(page.getByRole("link", { name: applications, exact: true })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Moje oferty", exact: true }).click();
  await heading(page, "Moje oferty");
});

test("another recruiter returns to own offers and cannot narrow to a foreign offer", async ({
  page,
}) => {
  await choose(page, "Tomasz Zieliński");
  await page.goto("/#/app/oferty");
  await page.getByRole("link", { name: "Zobacz ofertę", exact: true }).first().click();
  await page.getByRole("link", { name: "Wróć do moich ofert", exact: true }).click();
  await heading(page, "Moje oferty");

  await page.goto("/#/oferty/ai-product-manager");
  await expect(page.getByRole("link", { name: /Zobacz aplikacje/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Wróć do ofert", exact: true })).toHaveAttribute(
    "href",
    "#/oferty",
  );
  const foreign = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("doroboty.prototype.v1")!).applications[0].jobId as string,
  );
  await page.goto(`/#/app/kandydaci?oferta=${foreign}`);
  await heading(page, "Kandydaci");
  await expect(page.getByText("Beata Kruk")).toHaveCount(0);
});

test("candidates still return to the public listing", async ({ page }) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/oferty/ai-product-manager");
  await expect(page.getByRole("link", { name: /Zobacz aplikacje/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Wróć do ofert", exact: true }).click();
  await expect(page).toHaveURL(/#\/oferty$/);
});
