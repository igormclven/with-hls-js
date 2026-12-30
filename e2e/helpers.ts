import { expect, type Page } from "@playwright/test";

export interface CollectedErrors {
  errors: string[];
}

/** Recoge errores no capturados y errores de consola (excluye avisos). */
export function collectPageErrors(page: Page): CollectedErrors {
  const collected: CollectedErrors = { errors: [] };
  page.on("pageerror", (error) => collected.errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") collected.errors.push(`console: ${message.text()}`);
  });
  return collected;
}

export function expectNoErrors(collected: CollectedErrors): void {
  expect(collected.errors, collected.errors.join("\n")).toEqual([]);
}

export async function loadDefaultSignal(page: Page): Promise<void> {
  await page.getByRole("button", { name: /^Cargar señal$/ }).click();
  await expect(page.locator("#quality-select")).toBeEnabled();
  await expect(
    page.locator(".panel-heading").filter({ hasText: "Monitor principal" }).locator(".status-pill"),
  ).toHaveText(/Listo|Reproduciendo|En pausa/);
}

export async function startPlayback(page: Page): Promise<void> {
  await page.locator("video").evaluate((video: HTMLVideoElement) => {
    video.muted = true;
    // En WebKit la promesa de play() puede quedar pendiente aunque la
    // reproducción arranque; no bloqueamos el test esperándola.
    void video.play().catch(() => undefined);
  });
  await expect
    .poll(async () => {
      const state = await readVideo(page);
      return state.currentTime > 0.15 && !state.paused;
    })
    .toBe(true);
}

export async function readVideo(page: Page) {
  return page.locator("video").evaluate((video: HTMLVideoElement) => ({
    currentTime: video.currentTime,
    duration: video.duration,
    paused: video.paused,
    readyState: video.readyState,
    videoWidth: video.videoWidth,
    videoHeight: video.videoHeight,
    muted: video.muted,
    error: video.error ? video.error.message : null,
    textTracks: Array.from(video.textTracks).map((track) => ({
      label: track.label,
      language: track.language,
      mode: track.mode,
      cues: track.cues?.length ?? 0,
    })),
  }));
}

export async function readLogs(page: Page): Promise<string[]> {
  return page.locator(".event-scroll li").allInnerTexts();
}

export async function expectPlayingIn(page: Page, selector: string): Promise<void> {
  await expect
    .poll(async () => {
      const video = await page.locator(selector).evaluate((element: HTMLVideoElement) => ({
        time: element.currentTime,
        paused: element.paused,
        ready: element.readyState,
      }));
      return video.time > 0.4 && !video.paused && video.ready >= 3;
    })
    .toBe(true);
}
