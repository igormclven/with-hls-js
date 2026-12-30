import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { loadDefaultSignal } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function expectNoAxeViolations(page: Page, context: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => node.target.join(" ")).slice(0, 4),
  }));
  expect(summary, `${context}: ${JSON.stringify(summary, null, 2)}`).toEqual([]);
}

test.describe("accesibilidad", () => {
  test("laboratorio cargado sin violaciones axe en tema claro @cross", async ({ page }) => {
    await page.goto("/laboratorio");
    await loadDefaultSignal(page);
    await expectNoAxeViolations(page, "laboratorio cargado en claro");
  });

  test("rutas estáticas sin violaciones axe en claro y oscuro", async ({ page }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      for (const path of ["/", "/recetas", "/guia"]) {
        await page.goto(path, { waitUntil: "networkidle" });
        await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
        await expectNoAxeViolations(page, `${path} en ${colorScheme}`);
      }
    }
  });

  test("laboratorio en oscuro y estado de error sin violaciones axe", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/laboratorio");
    await loadDefaultSignal(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expectNoAxeViolations(page, "laboratorio cargado en oscuro");

    // Error de URL propia: estado de alerta visible y enfocable.
    await page.getByLabel(/URL del manifiesto/i).fill("ftp://invalido");
    await page.getByRole("button", { name: /Cargar URL/i }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /Solo se admiten URLs/i }),
    ).toBeVisible();
    await expectNoAxeViolations(page, "laboratorio con error de validación en oscuro");
  });

  test("laboratorio cargado y menú móvil sin violaciones axe @mobile", async ({ page }) => {
    await page.goto("/laboratorio");
    await loadDefaultSignal(page);
    await expectNoAxeViolations(page, "laboratorio móvil cargado");

    await page.goto("/");
    await page.locator(".site-header button[aria-label='Abrir menú']").click();
    await expect(page.getByRole("dialog", { name: "Menú de navegación" })).toBeVisible();
    await expectNoAxeViolations(page, "portada móvil con menú abierto");
  });
});
