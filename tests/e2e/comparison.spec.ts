import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function choose(page: Page, name: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
}
async function pick(page: Page, names: string[]) {
  for (const name of names) await page.getByRole("checkbox", { name: `Wybierz: ${name}` }).check();
}
async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations).toEqual([]);
}
async function expectNoOverflow(page: Page) {
  for (const width of [1280, 1100, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

test("candidate example reaches the recruiter, who chooses before and after reading it", async ({
  page,
}) => {
  const ownPart = "Przeprowadziłam rozmowy z klientami i sama ustaliłam zakres pierwszej wersji.";
  await choose(page, "Anna Kowalska");
  await page.goto("/#/aplikuj/ai-product-manager");
  // The scenario starts with a prepared, editable draft for Anna.
  await expect(page.getByLabel("Co się zmieniło?")).toHaveValue(/o 30% krócej/);
  await page.getByLabel("Co zrobiłeś(-aś) samodzielnie?").fill("krótko");
  await page.getByLabel("Co się zmieniło?").fill("");
  await page
    .getByLabel("Dlaczego pasujesz do tej roli?")
    .fill("Prowadziłam badania i wdrożenie automatyzacji obsługi zgłoszeń.");
  const send = page.getByRole("button", { name: "Wyślij aplikację", exact: true });
  await page.getByLabel("Co było do zrobienia?").fill("Klienci czekali na odpowiedź trzy dni.");
  await page.getByRole("checkbox").check();
  await send.click();
  await expect(page.getByLabel("Co zrobiłeś(-aś) samodzielnie?")).toBeFocused();
  await expect(page.getByRole("alert")).toHaveCount(1);
  await page.getByRole("button", { name: "Zapisz szkic", exact: true }).click();
  await page.reload();
  await expect(page.getByLabel("Co było do zrobienia?")).toHaveValue(/trzy dni/);
  await page.getByLabel("Co zrobiłeś(-aś) samodzielnie?").fill(ownPart);
  await page.getByLabel("Co się zmieniło?").fill("Klienci czekali jeden dzień zamiast trzech.");
  await expectNoOverflow(page);
  await expectAccessible(page);
  await page.screenshot({ path: "artifacts/application-form.png", fullPage: true });
  await page.getByRole("checkbox").check();
  await send.click();
  await page.getByRole("link", { name: "AI Product Manager", exact: true }).click();
  await expect(page.getByText(ownPart, { exact: true })).toBeVisible();

  await choose(page, "Karolina Wiśniewska");
  await page.getByRole("link", { name: "Kandydaci", exact: true }).click();
  await page.getByRole("link", { name: "Anna Kowalska", exact: true }).click();
  await expect(page.getByText(/^Prowadziłam badania i wdrożenie/)).toBeVisible();
  await expect(page.getByText(ownPart, { exact: true })).toBeVisible();
  await expectNoOverflow(page);
  await expectAccessible(page);
  await page.screenshot({ path: "artifacts/candidate-record.png", fullPage: true });
  await page.getByRole("link", { name: "Kandydaci", exact: true }).first().click();
  await page.getByRole("link", { name: "Porównaj kandydatów", exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(61);
  await expect(page.locator("main")).not.toContainText(ownPart);
  const save = page.getByRole("button", { name: "Zapisz i pokaż przykłady", exact: true });
  await expect(save).toBeDisabled();
  const scores = async (scope: string) =>
    (await page.locator(`${scope} .comparison-person .match-score`).allTextContents()).map((x) =>
      Number(x.replace(/\D/g, "")),
    );
  const sorting = page.getByRole("group", { name: "Sortuj" });
  await expect(sorting.getByRole("button")).toHaveText(["data zgłoszenia", "Match Score"]);
  const byDate = await scores("main");
  await sorting.getByRole("button", { name: "Match Score" }).click();
  await expect(page.locator("main")).toContainText("od najwyższego Match Score");
  expect(await scores("main")).toEqual([...byDate].sort((a, b) => b - a));
  await sorting.getByRole("button", { name: "data zgłoszenia" }).click();
  expect(await scores("main")).toEqual(byDate);
  await pick(page, ["Marek Nowak", "Ewa Lis", "Paweł Wrona", "Natalia Bąk"]);
  await expect(save).toBeEnabled();
  await page.getByRole("checkbox", { name: "Wybierz: Igor Czech" }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("checkbox", { name: "Wybierz: Olga Maj" })).toBeDisabled();
  await expectNoOverflow(page);
  await expectAccessible(page);
  await save.click();

  await expect(page.getByRole("heading", { name: "Wybierz jeszcze raz (maks. 5)" })).toBeFocused();
  await expect(page.getByText(ownPart, { exact: true })).toBeVisible();
  await expect(page.getByText("brak odpowiedzi", { exact: true })).toHaveCount(83);
  const tags = page.locator(".comparison-tags");
  await expect(tags.filter({ hasText: "komplet odpowiedzi" })).toHaveCount(30);
  await expect(tags.filter({ hasText: "odpowiedzi: 2 z 3" })).toHaveCount(5);
  await expect(tags.filter({ hasText: "bez odpowiedzi" })).toHaveCount(26);
  await expect(page.locator(".comparison-person .match-score")).toHaveCount(61);
  await expect(page.locator(".comparison-group > h3")).toHaveText([
    "Z odpowiedziami · 35",
    "Bez odpowiedzi · 26",
  ]);
  await expect(
    page
      .getByRole("list", { name: "Bez odpowiedzi" })
      .getByRole("checkbox", { name: "Wybierz: Natalia Bąk" }),
  ).toBeVisible();
  await expect(sorting.getByRole("button", { pressed: true })).toHaveText("data zgłoszenia");
  await sorting.getByRole("button", { name: "Match Score" }).click();
  const answered = await scores('[aria-label="Z odpowiedziami"]');
  expect(answered).toEqual([...answered].sort((a, b) => b - a));
  await sorting.getByRole("button", { name: "liczba odpowiedzi" }).click();
  const answeredTags = page
    .getByRole("list", { name: "Z odpowiedziami" })
    .locator(".comparison-tags");
  await expect(answeredTags.first()).toHaveText("komplet odpowiedzi");
  await expect(answeredTags.last()).toHaveText("odpowiedzi: 2 z 3");
  await page.screenshot({ path: "artifacts/comparison-desktop.png" });
  await page.setViewportSize({ width: 940, height: 1000 });
  await page.screenshot({ path: "artifacts/comparison-medium.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "artifacts/comparison-mobile.png" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();
  await pick(page, ["Marek Nowak", "Kamil Sowa", "Anna Kowalska"]);
  const status = page.locator(".comparison-bar [role=status]");
  await page.getByRole("button", { name: "90 i więcej (8)", exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(8);
  await expect(status).toHaveText("Wybrano 3, maks. 5 (ukryte przez filtr: 3)");
  await page.getByRole("button", { name: "Bez odpowiedzi (3)", exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(3);
  await expect(page.getByRole("checkbox", { name: "Wybierz: Natalia Bąk" })).toBeVisible();
  await page.getByRole("button", { name: "90 i więcej (3)", exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(26);
  await page.getByRole("button", { name: "Wszyscy (61)", exact: true }).click();
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(3);
  await page.getByLabel(/Co Cię przekonało.*Kamil Sowa/).fill("Sam zbudował skrypt i podał wynik.");
  await page.getByText("Zgłoszenie i CV: Kamil Sowa").click();
  await expect(page.locator("details[open]")).toContainText("Dlaczego pasujesz do tej roli?");
  await page.screenshot({ path: "artifacts/comparison-reason.png", fullPage: true });
  await expectNoOverflow(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Zapisz drugi wybór", exact: true }).click();

  const result = page.locator(".comparison-result > section");
  await expect(result.nth(0).getByRole("link")).toHaveText(["Marek Nowak"]);
  await expect(result.nth(0)).toContainText("Nie zapisano powodu.");
  await expect(result.nth(1)).toContainText("Sam zbudował skrypt i podał wynik.");
  await expect(result.nth(1).getByRole("link")).toHaveText(["Kamil Sowa", "Anna Kowalska"]);
  await expect(result.nth(2).getByRole("link")).toHaveText([
    "Ewa Lis",
    "Paweł Wrona",
    "Natalia Bąk",
    "Igor Czech",
  ]);
  await page.screenshot({ path: "artifacts/comparison-result.png", fullPage: true });
  await expectNoOverflow(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Zacznij wybór od nowa", exact: true }).click();
  await page.getByRole("button", { name: "Anuluj", exact: true }).click();
  await expect(result).toHaveCount(3);
  await page.getByRole("button", { name: "Zacznij wybór od nowa", exact: true }).click();
  await page.getByRole("button", { name: "Zacznij od nowa", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Wybierz osoby do rozmowy (maks. 5)" }),
  ).toBeVisible();
});

test("comparison stays within the company and prepared applicants stay out of the picker", async ({
  page,
}) => {
  await page.goto("/#/auth/sign-in");
  await expect(page.getByRole("button", { name: /^Wejdź jako/ })).toHaveCount(5);
  await choose(page, "Tomasz Zieliński");
  await page.goto("/#/app/porownanie/20000000-0000-4000-8000-000000000001");
  await expect(page.getByRole("heading", { name: "Nie znaleziono strony" })).toBeVisible();
});
