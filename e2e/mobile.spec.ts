import { expect, test } from "@playwright/test";

import { loadDefaultSignal, readVideo, startPlayback } from "./helpers";

test.describe("experiencia móvil", () => {
  test("sin desbordamiento horizontal en todas las rutas @mobile", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const path of ["/", "/laboratorio", "/recetas", "/guia", "/ruta-inexistente"]) {
      await page.goto(path, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `desbordamiento en ${path}`).toBeLessThanOrEqual(
        overflow.clientWidth + 1,
      );
    }
  });

  test("el menú móvil usa un dialog accesible y cierra al navegar o con Escape @mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const menuButton = page.locator(".site-header button[aria-haspopup='dialog']");
    await expect(menuButton).toBeVisible();
    await expect(menuButton).toHaveAttribute("aria-label", "Abrir menú");
    await expect(page.locator(".site-header nav[aria-label='Principal']")).toBeHidden();

    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    await expect(menuButton).toHaveAttribute("aria-label", "Cerrar menú");
    const dialog = page.getByRole("dialog", { name: "Menú de navegación" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("link", { name: "Recetas" }).click();
    await expect(page).toHaveURL(/\/recetas$/);
    await expect(page.getByRole("dialog", { name: "Menú de navegación" })).toBeHidden();

    await menuButton.click();
    await expect(page.getByRole("dialog", { name: "Menú de navegación" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Menú de navegación" })).toBeHidden();
    await expect(menuButton).toBeFocused();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(menuButton).toHaveAttribute("aria-label", "Abrir menú");
  });

  test("el laboratorio carga y reproduce en móvil @mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/laboratorio", { waitUntil: "networkidle" });
    await loadDefaultSignal(page);
    await expect(page.locator(".player-frame")).toBeVisible();
    await startPlayback(page);
    await expect.poll(async () => (await readVideo(page)).currentTime).toBeGreaterThan(0.4);
    await expect(page.locator("#quality-select")).toBeEnabled();
    await expect(page.locator("#telemetria-title")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
