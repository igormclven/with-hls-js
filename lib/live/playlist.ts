export const LIVE_SEGMENT_DURATION_SECONDS = 4;
export const LIVE_WINDOW_SEGMENTS = 8;
export const LIVE_CYCLE_SEGMENTS = 8;

export interface LiveRendition {
  id: "medium" | "low";
  label: string;
  width: number;
  height: number;
  bandwidth: number;
  codecs: string;
}

export const LIVE_RENDITIONS: readonly LiveRendition[] = [
  {
    id: "medium",
    label: "480p",
    width: 854,
    height: 480,
    bandwidth: 534000,
    codecs: "avc1.4d401e,mp4a.40.2",
  },
  {
    id: "low",
    label: "360p",
    width: 640,
    height: 360,
    bandwidth: 334000,
    codecs: "avc1.4d401e,mp4a.40.2",
  },
] as const;

const SEGMENT_MS = LIVE_SEGMENT_DURATION_SECONDS * 1000;

export function getLiveSequence(nowMs: number): number {
  return Math.floor(nowMs / SEGMENT_MS);
}

function pad3(value: number): number | string {
  return String(value).padStart(3, "0");
}

export function getLiveRendition(id: string): LiveRendition | undefined {
  return LIVE_RENDITIONS.find((rendition) => rendition.id === id);
}

/** Manifiesto maestro del directo sintético. Las variantes son relativas a /api/live/master.m3u8. */
export function buildLiveMasterPlaylist(): string {
  const lines = ["#EXTM3U", "#EXT-X-VERSION:7", "#EXT-X-INDEPENDENT-SEGMENTS"];

  for (const rendition of LIVE_RENDITIONS) {
    lines.push(
      `#EXT-X-STREAM-INF:BANDWIDTH=${rendition.bandwidth},RESOLUTION=${rendition.width}x${rendition.height},FRAME-RATE=30.000,CODECS="${rendition.codecs}"`,
      `${rendition.id}.m3u8`,
    );
  }

  return `${lines.join("\n")}\n`;
}

/**
 * Playlist en directo con ventana deslizante.
 * La secuencia avanza con el reloj y los segmentos locales se reutilizan cíclicamente.
 * Al cruzar el límite del ciclo se marca EXT-X-DISCONTINUITY.
 */
export function buildLiveMediaPlaylist(renditionId: string, nowMs: number): string | null {
  const rendition = getLiveRendition(renditionId);
  if (!rendition) return null;

  const currentSequence = getLiveSequence(nowMs);
  const firstSequence = currentSequence - (LIVE_WINDOW_SEGMENTS - 1);
  const discontinuitySequence = Math.floor(firstSequence / LIVE_CYCLE_SEGMENTS);
  const playlistStartMs = firstSequence * SEGMENT_MS;

  const lines = [
    "#EXTM3U",
    "#EXT-X-VERSION:7",
    "#EXT-X-INDEPENDENT-SEGMENTS",
    `#EXT-X-TARGETDURATION:${LIVE_SEGMENT_DURATION_SECONDS}`,
    `#EXT-X-MEDIA-SEQUENCE:${firstSequence}`,
    `#EXT-X-DISCONTINUITY-SEQUENCE:${discontinuitySequence}`,
    `#EXT-X-PROGRAM-DATE-TIME:${new Date(playlistStartMs).toISOString()}`,
    `#EXT-X-MAP:URI="/hls/live/${rendition.id}/init.mp4"`,
  ];

  for (let sequence = firstSequence; sequence <= currentSequence; sequence += 1) {
    const segmentIndex =
      ((sequence % LIVE_CYCLE_SEGMENTS) + LIVE_CYCLE_SEGMENTS) % LIVE_CYCLE_SEGMENTS;
    const isWrap = segmentIndex === 0 && sequence !== firstSequence;
    if (isWrap) lines.push("#EXT-X-DISCONTINUITY");
    lines.push(
      `#EXTINF:${LIVE_SEGMENT_DURATION_SECONDS}.000,`,
      `/hls/live/${rendition.id}/seg_${pad3(segmentIndex)}.m4s`,
    );
  }

  return `${lines.join("\n")}\n`;
}
