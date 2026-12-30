import { describe, expect, it } from "vitest";

import {
  LIVE_CYCLE_SEGMENTS,
  LIVE_RENDITIONS,
  LIVE_SEGMENT_DURATION_SECONDS,
  LIVE_WINDOW_SEGMENTS,
  buildLiveMasterPlaylist,
  buildLiveMediaPlaylist,
  getLiveRendition,
  getLiveSequence,
} from "@/lib/live/playlist";

const STEP = LIVE_SEGMENT_DURATION_SECONDS * 1000;

describe("playlists del directo sintético", () => {
  it("genera un maestro con las dos calidades", () => {
    const master = buildLiveMasterPlaylist();
    expect(master.startsWith("#EXTM3U")).toBe(true);
    expect(master.match(/EXT-X-STREAM-INF/g)).toHaveLength(LIVE_RENDITIONS.length);
    expect(master).toContain("medium.m3u8");
    expect(master).toContain("low.m3u8");
    expect(master).toContain("RESOLUTION=854x480");
    expect(master).toContain("RESOLUTION=640x360");
    expect(master.endsWith("\n")).toBe(true);
  });

  it("calcula la secuencia a partir del reloj", () => {
    expect(getLiveSequence(0)).toBe(0);
    expect(getLiveSequence(STEP - 1)).toBe(0);
    expect(getLiveSequence(STEP)).toBe(1);
    expect(getLiveSequence(STEP * 10 + 123)).toBe(10);
  });

  it("devuelve una ventana deslizante con discontinuidad al cruzar el ciclo", () => {
    const sequence = 10;
    const playlist = buildLiveMediaPlaylist("medium", sequence * STEP + 500);
    expect(playlist).not.toBeNull();
    if (!playlist) return;

    expect(playlist).toContain(`#EXT-X-TARGETDURATION:${LIVE_SEGMENT_DURATION_SECONDS}`);
    expect(playlist).toContain(`#EXT-X-MEDIA-SEQUENCE:${sequence - (LIVE_WINDOW_SEGMENTS - 1)}`);
    expect(playlist).toContain("#EXT-X-DISCONTINUITY-SEQUENCE:0");
    expect(playlist).toContain('#EXT-X-MAP:URI="/hls/live/medium/init.mp4"');
    expect(playlist).toContain("#EXT-X-DISCONTINUITY");
    expect(playlist).not.toContain("#EXT-X-ENDLIST");
    expect(playlist.match(/#EXTINF:4\.000,/g)).toHaveLength(LIVE_WINDOW_SEGMENTS);

    const segmentUris = playlist.split("\n").filter((line) => line.startsWith("/hls/live/"));
    expect(segmentUris).toEqual([
      "/hls/live/medium/seg_003.m4s",
      "/hls/live/medium/seg_004.m4s",
      "/hls/live/medium/seg_005.m4s",
      "/hls/live/medium/seg_006.m4s",
      "/hls/live/medium/seg_007.m4s",
      "/hls/live/medium/seg_000.m4s",
      "/hls/live/medium/seg_001.m4s",
      "/hls/live/medium/seg_002.m4s",
    ]);
    expect(playlist.indexOf("#EXT-X-DISCONTINUITY")).toBeLessThan(playlist.indexOf("seg_000.m4s"));
  });

  it("incrementa la secuencia y desplaza la ventana al avanzar el reloj", () => {
    const before = buildLiveMediaPlaylist("low", STEP * 20 + 100);
    const after = buildLiveMediaPlaylist("low", STEP * 21 + 100);
    expect(before).not.toBeNull();
    expect(after).not.toBeNull();
    if (!before || !after) return;
    const mediaSeq = (value: string) => Number(/EXT-X-MEDIA-SEQUENCE:(\d+)/.exec(value)?.[1]);
    expect(mediaSeq(after)).toBe(mediaSeq(before) + 1);
    expect(after).not.toEqual(before);
  });

  it("marca la discontinuidad de secuencia cuando la ventana empieza en un ciclo nuevo", () => {
    const atStartOfCycle = 8;
    const playlist = buildLiveMediaPlaylist("medium", atStartOfCycle * STEP + 10);
    expect(playlist).not.toBeNull();
    if (!playlist) return;
    expect(playlist).toContain("#EXT-X-MEDIA-SEQUENCE:1");
    expect(playlist).toContain("#EXT-X-DISCONTINUITY-SEQUENCE:0");
    // La ventana 1..8 incluye el cruce en 8.
    expect(playlist).toContain("#EXT-X-DISCONTINUITY");

    const nextCycleWindow = buildLiveMediaPlaylist("medium", 15 * STEP + 10);
    expect(nextCycleWindow).not.toBeNull();
    if (!nextCycleWindow) return;
    expect(nextCycleWindow).toContain("#EXT-X-MEDIA-SEQUENCE:8");
    expect(nextCycleWindow).toContain("#EXT-X-DISCONTINUITY-SEQUENCE:1");
    // Empieza justo en seg_000: no debe marcar discontinuidad dentro de la ventana.
    expect(nextCycleWindow).not.toContain("#EXT-X-DISCONTINUITY\n");
  });

  it("devuelve null para calidades desconocidas y resuelve las conocidas", () => {
    expect(buildLiveMediaPlaylist("ultra", Date.now())).toBeNull();
    expect(getLiveRendition("medium")?.width).toBe(854);
    expect(getLiveRendition("low")?.height).toBe(360);
    expect(LIVE_CYCLE_SEGMENTS).toBe(LIVE_WINDOW_SEGMENTS);
  });
});
