import { expect, test } from "@playwright/test";

import { collectPageErrors, expectNoErrors, expectPlayingIn, readVideo } from "./helpers";

test.describe("portada y privacidad", () => {
  test("ninguna ruta hace peticiones externas ni descarga HLS.js antes de interactuar", async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));

    for (const path of ["/", "/laboratorio", "/recetas", "/guia"]) {
      requests.length = 0;
      await page.goto(path, { waitUntil: "networkidle" });
      const external = requests.filter((url) => !url.startsWith("http://127.0.0.1:3210"));
      expect(external, `peticiones externas en ${path}`).toEqual([]);
      expect(
        requests.some((url) => url.includes("hls.worker.js")),
        `worker en ${path}`,
      ).toBe(false);
      expect(
        requests.some((url) => /\.m3u8|\.m4s/.test(url)),
        `medios en ${path}`,
      ).toBe(false);
    }
  });

  test("la demo de la portada no carga nada hasta pulsar y luego reproduce", async ({ page }) => {
    const errors = collectPageErrors(page);
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));

    await page.goto("/", { waitUntil: "networkidle" });
    const video = page.locator("video");
    await expect(video).toHaveAttribute("poster", "/hls/demo/poster.jpg");
    expect(requests.some((url) => url.includes("hls.worker.js"))).toBe(false);
    await expect(page.locator(".monitor-card .status-pill")).toHaveText("Sin cargar");

    await page.getByRole("button", { name: /Cargar demo local/i }).click();
    await expect(page.locator(".monitor-card .status-pill")).toHaveText(/Listo|Reproduciendo/);
    await expect
      .poll(() => requests.some((url) => url.endsWith("/vendor/hls.worker.js")))
      .toBe(true);
    await expect
      .poll(() => requests.some((url) => url.endsWith("/hls/demo/master.m3u8")))
      .toBe(true);

    await video.evaluate(async (element: HTMLVideoElement) => {
      element.muted = true;
      await element.play();
    });
    await expectPlayingIn(page, ".monitor-card video");
    await expect(page.locator(".monitor-card .status-pill")).toHaveText("Reproduciendo");
    const state = await readVideo(page);
    expect(state.videoWidth).toBeGreaterThan(0);
    expectNoErrors(errors);
  });

  test("el presupuesto de transferencia inicial en móvil es inferior a 500 KB por ruta", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      locale: "es-ES",
    });
    const page = await context.newPage();
    const measurements: Record<string, number> = {};

    for (const path of ["/", "/laboratorio", "/recetas", "/guia"]) {
      await page.goto(path, { waitUntil: "networkidle" });
      const bytes = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0] as
          | PerformanceNavigationTiming
          | undefined;
        const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
        const resourceBytes = resources
          .filter((entry) => entry.initiatorType !== "video")
          .reduce((total, entry) => total + (entry.transferSize || entry.encodedBodySize || 0), 0);
        return Math.round(((nav?.transferSize ?? 0) + resourceBytes) / 1024);
      });
      measurements[path] = bytes;
      expect(bytes, `transferencia inicial de ${path}: ${bytes} KB`).toBeLessThan(500);
    }
    console.log("Transferencia inicial (KB):", JSON.stringify(measurements));
    await context.close();
  });

  test("enlaza directamente al laboratorio desde la demo", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("link", { name: /Abrir laboratorio/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/laboratorio$/);
    await expect(page.getByRole("button", { name: /^Cargar señal$/ })).toBeVisible();
  });
});
