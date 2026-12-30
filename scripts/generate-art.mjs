// Genera la imagen Open Graph y los iconos PNG a partir de HTML/SVG.
// Requiere Playwright con Chromium instalado: npx playwright install chromium
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const font = (name) => readFileSync(join(root, "app", "fonts", name)).toString("base64");

const space = font("space-grotesk-latin.woff2");
const instrument = font("instrument-sans-latin.woff2");
const mono = font("jetbrains-mono-latin.woff2");

const glyph = `<svg viewBox="0 0 40 40" width="100%" height="100%"><rect width="40" height="40" rx="10" fill="#ff7a45"/><path d="M9 20h4l3-7 5 14 3-9 2 2h5" fill="none" stroke="#1b0c05" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30.5" cy="10" r="2.5" fill="#1b0c05"/></svg>`;

const ogHtml = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: "Space"; src: url(data:font/woff2;base64,${space}) format("woff2"); font-weight: 400 700; }
  @font-face { font-family: "Instrument"; src: url(data:font/woff2;base64,${instrument}) format("woff2"); font-weight: 400 700; }
  @font-face { font-family: "Mono"; src: url(data:font/woff2;base64,${mono}) format("woff2"); font-weight: 400 700; }
  * { box-sizing: border-box; }
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body {
    position: relative;
    background:
      radial-gradient(700px 480px at 8% 0%, rgba(255,122,69,.17), transparent 70%),
      radial-gradient(620px 480px at 95% 18%, rgba(124,229,184,.13), transparent 70%),
      #071011;
    color: #f0f4ee;
    font-family: "Instrument", sans-serif;
  }
  .grid { position: absolute; inset: 0; background-image: linear-gradient(to right, rgba(240,244,238,.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(240,244,238,.055) 1px, transparent 1px); background-size: 36px 36px; }
  .frame { position: absolute; inset: 26px; border: 1px solid rgba(160,190,184,.22); border-radius: 18px; }
  .top { position: absolute; left: 64px; right: 64px; top: 54px; display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 14px; font-family: "Space"; font-weight: 700; font-size: 26px; letter-spacing: -.02em; }
  .brand .mark { width: 46px; height: 46px; }
  .kicker { font-family: "Mono"; font-size: 13px; letter-spacing: .17em; text-transform: uppercase; color: #ff9b70; }
  .left { position: absolute; left: 64px; top: 138px; width: 600px; }
  h1 { margin: 0; font-family: "Space"; font-weight: 700; font-size: 94px; line-height: .93; letter-spacing: -.055em; }
  h1 span { color: #ff7a45; }
  .sub { margin-top: 26px; max-width: 530px; color: #b8c8c4; font-size: 22px; line-height: 1.42; }
  .chips { display: flex; flex-wrap: wrap; gap: 9px; margin-top: 26px; }
  .chip { border: 1px solid rgba(160,190,184,.3); border-radius: 999px; padding: 7px 14px; font-family: "Mono"; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: #d4dfdb; }
  .monitor { position: absolute; right: 60px; top: 132px; width: 430px; border: 1px solid rgba(160,190,184,.34); border-radius: 16px; background: #0b1617; box-shadow: 0 30px 80px rgba(0,0,0,.5); overflow: hidden; }
  .monitor-bar { display: flex; justify-content: space-between; align-items: center; padding: 13px 16px; border-bottom: 1px solid rgba(160,190,184,.22); font-family: "Mono"; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #9db0ab; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #ff7a45; margin-right: 7px; }
  .screen { margin: 14px; height: 230px; border-radius: 10px; border: 1px solid rgba(160,190,184,.25); background: radial-gradient(340px 260px at 55% 40%, #1d4343, #0a1516 75%); padding: 22px 24px; position: relative; overflow: hidden; }
  .screen .ghost { position: absolute; right: -14px; bottom: -66px; font-family: "Space"; font-weight: 700; font-size: 230px; letter-spacing: -.08em; color: rgba(240,244,238,.05); }
  .tc-label { font-family: "Mono"; font-size: 11px; letter-spacing: .16em; color: #9db0ab; text-transform: uppercase; }
  .tc { margin-top: 8px; font-family: "Mono"; font-weight: 700; font-size: 46px; letter-spacing: -.04em; color: #f2f4ee; }
  .bars { margin-top: 22px; display: grid; gap: 9px; width: 215px; position: relative; }
  .bar-row { display: grid; grid-template-columns: 56px 1fr; align-items: center; gap: 10px; font-family: "Mono"; font-size: 11px; color: #c3d1cd; }
  .track { height: 9px; border-radius: 99px; background: rgba(160,190,184,.18); overflow: hidden; }
  .fill { height: 100%; border-radius: 99px; }
  .monitor-foot { display: flex; justify-content: space-between; padding: 0 16px 15px; font-family: "Mono"; font-size: 11px; letter-spacing: .08em; color: #9db0ab; }
  .footer { position: absolute; left: 64px; right: 64px; bottom: 52px; display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(160,190,184,.22); padding-top: 17px; font-family: "Mono"; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: #91a6a1; }
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="frame"></div>
  <div class="top">
    <div class="brand"><div class="mark">${glyph}</div>HLS Player Lab</div>
    <div class="kicker">Laboratorio de streaming adaptativo</div>
  </div>
  <div class="left">
    <h1>Tu stream,<br /><span>bajo control.</span></h1>
    <div class="sub">Calidad adaptativa, pistas, subtítulos, directo con DVR y telemetría real con Next.js y HLS.js.</div>
    <div class="chips"><span class="chip">HLS.js 1.7.5</span><span class="chip">Next.js 16.5</span><span class="chip">React 19.3</span><span class="chip">TypeScript 7.1</span></div>
  </div>
  <div class="monitor">
    <div class="monitor-bar"><span><span class="dot"></span>Monitor 01 · Señal local</span><span>PLAYING</span></div>
    <div class="screen">
      <div class="ghost">HLS</div>
      <div class="tc-label">Timecode</div>
      <div class="tc">00:24:08:12</div>
      <div class="bars">
        <div class="bar-row"><span>720p</span><div class="track"><div class="fill" style="width:82%;background:#ff7a45"></div></div></div>
        <div class="bar-row"><span>480p</span><div class="track"><div class="fill" style="width:58%;background:#ffc14d"></div></div></div>
        <div class="bar-row"><span>360p</span><div class="track"><div class="fill" style="width:34%;background:#7ce5b8"></div></div></div>
      </div>
    </div>
    <div class="monitor-foot"><span>2 pistas de audio</span><span>Subtítulos ES / EN</span><span>Directo + DVR</span></div>
  </div>
  <div class="footer"><span>with-hls-js-one.vercel.app</span><span>Demo local · sin cookies · sin analítica</span></div>
</body>
</html>`;

const iconHtml = (size) => `<!doctype html><html><head><style>
  html,body{margin:0;width:${size}px;height:${size}px;background:#071011;display:grid;place-items:center;}
  .mark{width:${Math.round(size * 0.68)}px;height:${Math.round(size * 0.68)}px;}
</style></head><body><div class="mark">${glyph.replace('rx="10"', `rx="${Math.round(40 * 0.26)}"`)}</div></body></html>`;

const browser = await chromium.launch();

const ogPage = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
await ogPage.setContent(ogHtml, { waitUntil: "load" });
await ogPage.evaluate(() => document.fonts.ready);
await ogPage.screenshot({ path: join(root, "public", "og-image.png") });
await ogPage.close();

for (const [file, size] of [
  [join(root, "public", "icon-192.png"), 192],
  [join(root, "public", "icon-512.png"), 512],
  [join(root, "app", "apple-icon.png"), 180],
]) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
    deviceScaleFactor: 1,
  });
  await page.setContent(iconHtml(size), { waitUntil: "load" });
  await page.screenshot({ path: file });
  await page.close();
}

await browser.close();
console.log(
  "Arte generado: public/og-image.png, public/icon-192.png, public/icon-512.png, app/apple-icon.png",
);
