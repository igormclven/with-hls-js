import { describe, expect, it } from "vitest";

import {
  DASH,
  STATUS_LABELS,
  bufferPercent,
  compactLevelLabel,
  computeBufferAhead,
  formatBitrate,
  formatClock,
  formatRate,
  formatResolution,
  formatSeconds,
  formatTime,
  getSeekableRange,
  levelLabel,
} from "@/lib/player/format";

function ranges(entries: Array<[number, number]>): TimeRanges {
  return {
    length: entries.length,
    start: (index: number) => entries[index]?.[0] ?? 0,
    end: (index: number) => entries[index]?.[1] ?? 0,
  } as TimeRanges;
}

describe("formateo de métricas", () => {
  it("formatea bitrates", () => {
    expect(formatBitrate(null)).toBe(DASH);
    expect(formatBitrate(undefined)).toBe(DASH);
    expect(formatBitrate(Number.NaN)).toBe(DASH);
    expect(formatBitrate(0)).toBe(DASH);
    expect(formatBitrate(900)).toBe("1 kbps");
    expect(formatBitrate(250_000)).toBe("250 kbps");
    expect(formatBitrate(884_000)).toBe("884 kbps");
    expect(formatBitrate(1_500_000)).toBe("1.50 Mbps");
    expect(formatBitrate(6_221_600)).toBe("6.22 Mbps");
  });

  it("formatea tiempos y segundos", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(65)).toBe("01:05");
    expect(formatTime(3725)).toBe("01:02:05");
    expect(formatTime(65, { hours: true })).toBe("00:01:05");
    expect(formatTime(Infinity)).toBe(DASH);
    expect(formatTime(-1)).toBe(DASH);
    expect(formatTime(null)).toBe(DASH);
    expect(formatSeconds(12.34)).toBe("12.3 s");
    expect(formatSeconds(12.34, 0)).toBe("12 s");
    expect(formatSeconds(Number.POSITIVE_INFINITY)).toBe(DASH);
  });

  it("formatea velocidad, resolución y niveles", () => {
    expect(formatRate(1)).toBe("1×");
    expect(formatRate(1.25)).toBe("1.25×");
    expect(formatRate(0.5)).toBe("0.5×");
    expect(formatRate(Number.NaN)).toBe("1×");
    expect(formatResolution(1280, 720)).toBe("1280 × 720");
    expect(formatResolution(0, 720)).toBe(DASH);
    expect(formatResolution(null, null)).toBe(DASH);

    const level = { index: 2, width: 1280, height: 720, bitrate: 884_000, name: "720" };
    expect(levelLabel(level)).toBe("720p · 884 kbps");
    expect(compactLevelLabel(level)).toBe("720p");
    expect(levelLabel({ index: 0, width: 0, height: 0, bitrate: 0, name: "" })).toBe("Nivel 1");
    expect(compactLevelLabel(null)).toBe(DASH);
  });

  it("calcula el búfer continuo por delante", () => {
    expect(computeBufferAhead(null, 4)).toBe(0);
    expect(computeBufferAhead(ranges([]), 4)).toBe(0);
    expect(computeBufferAhead(ranges([[0, 10]]), 2)).toBe(8);
    expect(computeBufferAhead(ranges([[0, 10]]), 0)).toBe(10);
    expect(computeBufferAhead(ranges([[0, 10]]), 10)).toBe(0);
    // Un hueco no cuenta como búfer reproducible.
    expect(
      computeBufferAhead(
        ranges([
          [0, 10],
          [15, 20],
        ]),
        9,
      ),
    ).toBe(1);
    // Un hueco de 0,1 s se tolera para enlazar rangos, pero el hueco no suma búfer.
    expect(
      computeBufferAhead(
        ranges([
          [0, 10],
          [10.1, 20],
        ]),
        5,
      ),
    ).toBeCloseTo(14.9, 5);
    // Un rango muy por delante del playhead no es búfer inmediato.
    expect(computeBufferAhead(ranges([[8, 12]]), 0)).toBe(0);
  });

  it("obtiene el rango seekable y el porcentaje de búfer", () => {
    expect(getSeekableRange(ranges([]))).toEqual({ start: 0, end: 0 });
    expect(
      getSeekableRange(
        ranges([
          [2, 30],
          [30, 42],
        ]),
      ),
    ).toEqual({ start: 2, end: 42 });
    expect(bufferPercent(15, 30)).toBe(50);
    expect(bufferPercent(45, 30)).toBe(100);
    expect(bufferPercent(-1, 30)).toBe(0);
    expect(bufferPercent(10, 0)).toBe(0);
  });

  it("expone etiquetas de estado y un reloj estable", () => {
    expect(STATUS_LABELS.idle).toBe("Sin cargar");
    expect(STATUS_LABELS.playing).toBe("Reproduciendo");
    expect(STATUS_LABELS.error).toBe("Error");
    expect(formatClock(new Date(2026, 0, 1, 9, 5, 7, 42).getTime())).toBe("09:05:07.042");
  });
});
