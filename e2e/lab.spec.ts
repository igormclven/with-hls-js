import { expect, test } from "@playwright/test";

import { loadDefaultSignal, readLogs, readVideo, startPlayback } from "./helpers";

test.describe("laboratorio HLS", () => {
  test("VOD local: carga, reproduce, niveles, audio, subtítulos y telemetría @cross", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));

    await page.goto("/laboratorio", { waitUntil: "networkidle" });
    expect(requests.some((url) => url.includes("hls.worker.js"))).toBe(false);
    expect(requests.some((url) => /\.m3u8|\.m4s/.test(url))).toBe(false);
    await expect(page.locator(".event-scroll li")).toHaveCount(0);

    await loadDefaultSignal(page);
    await expect
      .poll(() => requests.some((url) => url.endsWith("/vendor/hls.worker.js")))
      .toBe(true);
    await expect
      .poll(() => requests.some((url) => url.endsWith("/hls/demo/master.m3u8")))
      .toBe(true);

    await expect(page.locator("#quality-select option")).toHaveCount(4);
    await expect(page.locator("#quality-select option")).toContainText([
      /Automático/,
      /360p · 334 kbps/,
      /480p · 534 kbps/,
      /720p · 884 kbps/,
    ]);
    await expect(page.locator("#audio-select option")).toHaveText(["Español (es)", "English (en)"]);
    await expect(page.locator("#subtitle-select option")).toHaveText([
      "Desactivados",
      "Español (es)",
      "English (en)",
    ]);
    await expect(page.locator("#subtitle-select")).toHaveValue("0");
    await expect(page.locator("#audio-select")).toHaveValue("0");

    const logs = await readLogs(page);
    expect(logs.join("\n")).toContain("Manifiesto");
    expect(logs.join("\n")).toContain("3 calidades disponibles");
    expect(logs.join("\n")).toContain("2 pista(s) disponibles");
    expect(logs.join("\n")).toContain("automático: Español");

    await startPlayback(page);
    await expect.poll(async () => (await readVideo(page)).currentTime).toBeGreaterThan(0.5);
    await expect(
      page
        .locator(".panel-heading")
        .filter({ hasText: "Monitor principal" })
        .locator(".status-pill"),
    ).toHaveText("Reproduciendo");

    await expect
      .poll(
        async () =>
          (await readVideo(page)).textTracks.find((track) => track.label === "Español")?.cues ?? 0,
      )
      .toBeGreaterThan(0);
    const state = await readVideo(page);
    const spanish = state.textTracks.find((track) => track.label === "Español");
    expect(spanish?.mode).toBe("showing");

    const telemetry = page.locator("#telemetria-title").locator("xpath=ancestor::section");
    await expect(telemetry).toContainText("HLS.js 1.7.5");
    await expect(telemetry).toContainText("Reproduciendo");
    await expect(telemetry).toContainText("1280 × 720");
    await expect(telemetry).toContainText("884 kbps");
    await expect(telemetry).toContainText("720p · auto");
    expect(pageErrors).toEqual([]);
  });

  test("controles de calidad, audio, subtítulos y velocidad @cross", async ({ page }) => {
    await page.goto("/laboratorio");
    await loadDefaultSignal(page);
    await startPlayback(page);
    await expect.poll(async () => (await readVideo(page)).currentTime).toBeGreaterThan(0.4);

    // Calidad manual y vuelta a automático.
    await page.locator("#quality-select").selectOption("0");
    await expect
      .poll(async () => (await readLogs(page)).join("\n"))
      .toContain("Selección manual: 360p");
    await expect.poll(async () => (await readLogs(page)).join("\n")).toContain("360p · 334 kbps");
    await expect(page.locator('#quality-select option[value="auto"]')).toContainText(
      "Automático · 360p",
    );
    await page.locator("#quality-select").selectOption("auto");
    await expect
      .poll(async () => (await readLogs(page)).join("\n"))
      .toContain("Selección automática (ABR)");

    // Audio.
    await page.locator("#audio-select").selectOption("1");
    await expect(page.locator("#audio-select")).toHaveValue("1");
    await expect(page.getByText("Sonando: English")).toBeVisible();
    await expect.poll(async () => (await readLogs(page)).join("\n")).toContain("Pista «English»");

    // Subtítulos en inglés y desactivados.
    await page.locator("#subtitle-select").selectOption("1");
    await expect
      .poll(async () => {
        const english = (await readVideo(page)).textTracks.find(
          (track) => track.label === "English",
        );
        return english ? `${english.mode}:${english.cues}` : "";
      })
      .toMatch(/^showing:[1-9]\d*$/);
    await expect(page.getByText("Mostrando: English")).toBeVisible();
    await page.locator("#subtitle-select").selectOption("off");
    await expect(page.locator("#subtitle-select")).toHaveValue("off");
    await expect(page.getByText("Sin subtítulos activos.")).toBeVisible();
    await expect.poll(async () => (await readLogs(page)).join("\n")).toContain("Desactivados");

    // Velocidad.
    await page.locator("#speed-select").selectOption("1.5");
    await expect(page.locator("#speed-select")).toHaveValue("1.5");
    await expect
      .poll(async () =>
        page.locator("video").evaluate((video: HTMLVideoElement) => video.playbackRate),
      )
      .toBe(1.5);
  });

  test("el reproductor aplica la nueva configuración y conserva la posición", async ({ page }) => {
    await page.goto("/laboratorio");
    await loadDefaultSignal(page);
    const snippet = page.locator("#codigo-title").locator("xpath=ancestor::section").locator("pre");
    await expect(snippet).toContainText("maxBufferLength: 30");
    await expect(snippet).not.toContainText("liveSyncDurationCount");

    await startPlayback(page);
    await expect.poll(async () => (await readVideo(page)).currentTime).toBeGreaterThan(1);
    const before = (await readVideo(page)).currentTime;

    await page.locator("#cfg-max-buffer").fill("45");
    const configSection = page.locator("#ajustes-title").locator("xpath=ancestor::section");
    await expect(configSection).toContainText("Sin aplicar");
    await page.getByRole("button", { name: /Aplicar y recargar/i }).click();
    await expect(configSection).toContainText("Configuración aplicada");
    await expect(snippet).toContainText("maxBufferLength: 45");
    await expect
      .poll(async () => (await readVideo(page)).currentTime, { timeout: 15_000 })
      .toBeGreaterThan(before - 2);
    await expect(page.locator("#cfg-max-buffer")).toHaveValue("45");
    await expect(page.getByRole("button", { name: /Aplicar y recargar/i })).toBeDisabled();

    await page.locator("#cfg-live-sync").selectOption("5");
    await page.locator("#cfg-live-max").selectOption("5");
    await page.getByRole("button", { name: /Aplicar y recargar/i }).click();
    await expect(configSection).toContainText(
      "El máximo de latencia debe ser mayor que el objetivo",
    );
    await expect(snippet).toContainText("maxBufferLength: 45");

    // Corrige y aplica para poder restablecer después.
    await page.locator("#cfg-live-max").selectOption("6");
    await page.getByRole("button", { name: /Aplicar y recargar/i }).click();
    await expect(configSection).toContainText("Configuración aplicada");
    await page.getByRole("button", { name: /Restablecer/i }).click();
    await expect(configSection).toContainText("Ajustes restablecidos");
    await expect(snippet).toContainText("maxBufferLength: 30");
    await expect(page.locator("#cfg-max-buffer")).toHaveValue("30");
  });

  test("directo sintético: latencia, DVR, recarga de playlist y salto al borde @cross", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));

    await page.goto("/laboratorio?fuente=local-live", { waitUntil: "networkidle" });
    const liveRadio = page.getByRole("radio", { name: /Directo sintético/i });
    await expect(liveRadio).toBeChecked();
    expect(requests.some((url) => url.includes("/api/live/"))).toBe(false);

    await loadDefaultSignal(page);
    const livePanel = page.locator("#directo-title").locator("xpath=ancestor::section");
    await expect(livePanel).toBeVisible();
    await expect(page.locator("#quality-select option")).toHaveCount(3);
    await expect(page.locator("#audio-select")).toBeDisabled();
    await expect(page.locator("#subtitle-select")).toBeDisabled();

    await startPlayback(page);
    await expect.poll(async () => (await readVideo(page)).currentTime).toBeGreaterThan(1);
    const metrics = livePanel.locator(".metric-value");
    await expect.poll(async () => metrics.nth(0).innerText()).toMatch(/^\d+\.\d s$/);
    await expect
      .poll(async () => metrics.nth(0).innerText(), { timeout: 15_000 })
      .not.toBe("0.0 s");
    await expect.poll(async () => (await metrics.nth(1).innerText()).trim()).toBe("32 s");

    // La playlist debe recargarse periódicamente (target duration = 4 s).
    const playlistRequests = () =>
      requests.filter((url) => /\/api\/live\/(medium|low)\.m3u8/.test(url)).length;
    const initialPlaylistCount = playlistRequests();
    expect(initialPlaylistCount).toBeGreaterThan(0);
    await expect.poll(playlistRequests, { timeout: 15_000 }).toBeGreaterThan(initialPlaylistCount);

    const beforeSeek = await readVideo(page);
    await page.locator("video").evaluate((video: HTMLVideoElement) => {
      video.currentTime = Math.max(0, video.currentTime - 8);
    });
    await expect
      .poll(async () => (await readVideo(page)).currentTime)
      .toBeLessThan(beforeSeek.currentTime - 4);
    const behind = (await readVideo(page)).currentTime;
    await page.getByRole("button", { name: /Ir al directo/i }).click();
    await expect
      .poll(async () => (await readVideo(page)).currentTime, { timeout: 10_000 })
      .toBeGreaterThan(behind + 4);
    await expect
      .poll(async () => (await readLogs(page)).join("\n"))
      .toContain("Saltando al borde en vivo");
    const afterJump = await readVideo(page);
    expect(afterJump.paused).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test("error de red fatal con 404, mensaje claro y reintento manual @cross", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.route("**/hls/demo/master.m3u8", (route) =>
      route.fulfill({ status: 404, contentType: "text/plain", body: "no encontrado" }),
    );
    await page.goto("/laboratorio");
    await page.getByRole("button", { name: /^Cargar señal$/ }).click();

    const errorPanel = page.locator(".player-error");
    await expect(errorPanel).toBeVisible({ timeout: 15_000 });
    await expect(errorPanel).toContainText(/No se pudo descargar el manifiesto/i);
    await expect(errorPanel).toContainText("HTTP 404");
    await expect(
      page
        .locator(".panel-heading")
        .filter({ hasText: "Monitor principal" })
        .locator(".status-pill"),
    ).toHaveText("Error");
    expect((await readLogs(page)).join("\n")).toContain("ERROR");

    await page.unroute("**/hls/demo/master.m3u8");
    await errorPanel.getByRole("button", { name: /Reintentar/i }).click();
    await expect(page.locator("#quality-select")).toBeEnabled({ timeout: 15_000 });
    await expect(errorPanel).toHaveCount(0);
    await expect(
      page
        .locator(".panel-heading")
        .filter({ hasText: "Monitor principal" })
        .locator(".status-pill"),
    ).toHaveText(/Listo|Reproduciendo/);
    await startPlayback(page);
    await expect.poll(async () => (await readVideo(page)).currentTime).toBeGreaterThan(0.4);
    expect(pageErrors).toEqual([]);
  });

  test("URL propia válida, validación en vivo y sin persistencia", async ({ page }) => {
    await page.goto("/laboratorio");
    const input = page.getByLabel(/URL del manifiesto/i);
    const submit = page.getByRole("button", { name: /Cargar URL/i });

    await expect(page.locator("#quality-select")).toBeDisabled();
    await input.fill("ftp://example.com/master.m3u8");
    await submit.click();
    await expect(
      page.getByRole("alert").filter({ hasText: /Solo se admiten URLs/i }),
    ).toBeVisible();
    await expect(page.locator(".event-scroll li")).toHaveCount(0);

    const customUrl = new URL("/hls/demo/master.m3u8", page.url()).toString();
    await input.fill(customUrl);
    await submit.click();
    await expect(page.locator("#quality-select")).toBeEnabled();
    await expect(page.locator("#monitor-title")).toContainText("master.m3u8");
    await expect(page.getByText("URL personalizada cargada en el reproductor.")).toBeVisible();
    for (const radio of await page.getByRole("radio").all()) await expect(radio).not.toBeChecked();
    const logs = (await readLogs(page)).join("\n");
    expect(logs).toContain("Cargando «127.0.0.1 · master.m3u8»");
    expect(logs).not.toContain("token");

    const storage = await page.evaluate(() => JSON.stringify(localStorage));
    expect(storage).not.toContain("master.m3u8");
    expect(storage).not.toContain("127.0.0.1");
  });

  test("enlace profundo preselecciona sin cargar y fuente inválida cae a la local", async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));

    await page.goto("/laboratorio?fuente=apple-bipbop", { waitUntil: "networkidle" });
    await expect(page.getByRole("radio", { name: /Apple · BipBop Advanced/i })).toBeChecked();
    await expect(page.getByRole("button", { name: /^Cargar señal$/ })).toBeVisible();
    expect(requests.some((url) => url.includes("apple.com"))).toBe(false);
    expect(requests.some((url) => url.includes("hls.worker.js"))).toBe(false);
    await expect(page.locator(".event-scroll li")).toHaveCount(0);

    await page.goto("/laboratorio?fuente=no-existe", { waitUntil: "networkidle" });
    await expect(page.getByRole("radio", { name: /Señal de prueba/i })).toBeChecked();
  });

  test("navegador sin MSE ni HLS nativo muestra el aviso de incompatibilidad", async ({ page }) => {
    await page.addInitScript(() => {
      for (const key of ["MediaSource", "ManagedMediaSource", "WebKitMediaSource"]) {
        try {
          Object.defineProperty(window, key, { configurable: true, value: undefined });
        } catch {
          // Algunos navegadores no permiten redefinir la propiedad.
        }
      }
      HTMLMediaElement.prototype.canPlayType = () => "";
    });
    await page.goto("/laboratorio");
    await page.getByRole("button", { name: /^Cargar señal$/ }).click();
    const errorPanel = page.locator(".player-error");
    await expect(errorPanel).toBeVisible();
    await expect(errorPanel).toContainText("Este navegador no puede reproducir HLS");
    await expect(errorPanel.getByRole("button", { name: /Reintentar/i })).toHaveCount(0);
    await expect(
      page
        .locator(".panel-heading")
        .filter({ hasText: "Monitor principal" })
        .locator(".status-pill"),
    ).toHaveText("No compatible");
  });
});
