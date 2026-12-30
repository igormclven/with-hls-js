import { expect, test } from "@playwright/test";

import { collectPageErrors, expectNoErrors } from "./helpers";

const ROUTES = [
  { path: "/", heading: /Tu stream/ },
  { path: "/laboratorio", heading: "Laboratorio HLS" },
  { path: "/recetas", heading: "Recetas HLS.js" },
  { path: "/guia", heading: "Guía HLS.js + Next.js" },
];

test.describe("sitio", () => {
  test("las cuatro rutas cargan, navegan y tienen un h1 @cross", async ({ page }) => {
    const errors = collectPageErrors(page);
    for (const route of ROUTES) {
      await page.goto(route.path);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveText(route.heading);
      await expect(page.locator("main#contenido")).toBeVisible();
    }

    await page.goto("/");
    await page
      .getByRole("link", { name: /Abrir el laboratorio/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/laboratorio$/);
    await expect(
      page.locator(".site-header nav").getByRole("link", { name: "Laboratorio" }),
    ).toHaveAttribute("aria-current", "page");
    await page.locator(".site-header nav").getByRole("link", { name: "Recetas" }).click();
    await expect(page).toHaveURL(/\/recetas$/);
    expectNoErrors(errors);
  });

  test("recetas y guía exponen su contenido completo @cross", async ({ page }) => {
    await page.goto("/recetas");
    await expect(page.locator("article")).toHaveCount(8);
    await expect(page.locator("article#carga-segura")).toContainText("Cleanup");
    await expect(page.locator("article#directo-dvr-baja-latencia")).toBeVisible();
    await expect(page.getByRole("link", { name: /Abrir el directo sintético/i })).toHaveAttribute(
      "href",
      "/laboratorio?fuente=local-live",
    );

    await page.goto("/guia");
    for (const id of [
      "arquitectura",
      "hlsjs",
      "configuracion",
      "errores",
      "directo",
      "seguridad",
      "navegadores",
      "produccion",
      "antes-despues",
      "referencias",
    ]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await expect(page.locator("#guia")).toHaveCount(0);
    await expect(page.locator(".guide-toc a")).toHaveCount(10);
  });

  test("metadatos, canonical, Open Graph, sitemap, robots y manifest @cross", async ({
    page,
    request,
  }) => {
    const origin = "https://with-hls-js-one.vercel.app";
    for (const route of ROUTES) {
      await page.goto(route.path);
      await expect(page.locator("html")).toHaveAttribute("lang", "es");
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        route.path === "/" ? `${origin}` : `${origin}${route.path}`,
      );
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{60,}/);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        "content",
        /HLS Player Lab/,
      );
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        `${origin}/og-image.png`,
      );
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        "content",
        "summary_large_image",
      );
    }

    const robots = await request.get("/robots.txt");
    expect(robots.ok()).toBe(true);
    const robotsText = await robots.text();
    expect(robotsText).toContain(`Sitemap: ${origin}/sitemap.xml`);
    expect(robotsText).toContain(`Host: ${origin}`);

    const sitemap = await request.get("/sitemap.xml");
    const sitemapText = await sitemap.text();
    for (const path of ["", "/laboratorio", "/recetas", "/guia"]) {
      expect(sitemapText).toContain(`<loc>${origin}${path}</loc>`);
    }

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.ok()).toBe(true);
    const manifestJson = (await manifest.json()) as { name: string; icons: Array<{ src: string }> };
    expect(manifestJson.name).toBe("HLS Player Lab");
    expect(manifestJson.icons.map((icon) => icon.src)).toEqual(["/icon-192.png", "/icon-512.png"]);

    for (const asset of [
      "/og-image.png",
      "/icon.svg",
      "/apple-icon.png",
      "/icon-192.png",
      "/icon-512.png",
    ]) {
      const response = await request.get(asset);
      expect(response.ok(), asset).toBe(true);
    }

    const home = await page.goto("/");
    const headers = home?.headers() ?? {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["x-powered-by"]).toBeUndefined();
    expect([200, 304]).toContain(home?.status());
  });

  test("la página 404 es de marca y devuelve 404 @cross", async ({ page }) => {
    const response = await page.goto("/canal-que-no-existe");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("Este canal no existe");
    await expect(page.locator("main")).toContainText("404");
    await page.getByRole("link", { name: /Abrir el laboratorio/i }).click();
    await expect(page).toHaveURL(/\/laboratorio$/);
  });

  test("el tema claro/oscuro persiste y no provoca errores de hidratación", async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.goto("/");
    const toggle = page.locator(".site-header > .container-page .theme-select-wrap select");
    await toggle.selectOption("dark");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await page.evaluate(() => localStorage.getItem("hls-player-lab-theme"))).toBe("dark");

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await toggle.selectOption("light");
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await toggle.selectOption("system");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expectNoErrors(errors);
  });
});
