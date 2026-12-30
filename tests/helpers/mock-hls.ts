import { vi } from "vitest";

type Handler = (event: string, data: Record<string, unknown>) => void;

export interface MockLevel {
  width: number;
  height: number;
  bitrate: number;
  name?: string;
}

export interface MockTrack {
  name: string;
  lang: string;
}

const EVENTS = {
  MEDIA_ATTACHED: "hlsMediaAttached",
  MANIFEST_PARSED: "hlsManifestParsed",
  LEVEL_SWITCHED: "hlsLevelSwitched",
  AUDIO_TRACKS_UPDATED: "hlsAudioTracksUpdated",
  AUDIO_TRACK_SWITCHED: "hlsAudioTrackSwitched",
  SUBTITLE_TRACKS_UPDATED: "hlsSubtitleTracksUpdated",
  SUBTITLE_TRACK_SWITCH: "hlsSubtitleTrackSwitch",
  ERROR: "hlsError",
} as const;

const ERROR_TYPES = {
  NETWORK_ERROR: "networkError",
  MEDIA_ERROR: "mediaError",
  KEY_SYSTEM_ERROR: "keySystemError",
  MUX_ERROR: "muxError",
  OTHER_ERROR: "otherError",
} as const;

export const mockHlsState = {
  supported: true,
  levels: [
    { width: 640, height: 360, bitrate: 334000, name: "" },
    { width: 854, height: 480, bitrate: 534000, name: "" },
    { width: 1280, height: 720, bitrate: 884000, name: "" },
  ] as MockLevel[],
  audioTracks: [
    { name: "Español", lang: "es" },
    { name: "English", lang: "en" },
  ] as MockTrack[],
  subtitleTracks: [
    { name: "Español", lang: "es" },
    { name: "English", lang: "en" },
  ] as MockTrack[],
  instances: [] as MockHls[],
  currentLevel: 2,
  latency: 12.5,
  liveSyncPosition: 42,
  bandwidthEstimate: 1_500_000,
};

export function resetMockHls(): void {
  mockHlsState.supported = true;
  mockHlsState.levels = [
    { width: 640, height: 360, bitrate: 334000, name: "" },
    { width: 854, height: 480, bitrate: 534000, name: "" },
    { width: 1280, height: 720, bitrate: 884000, name: "" },
  ];
  mockHlsState.audioTracks = [
    { name: "Español", lang: "es" },
    { name: "English", lang: "en" },
  ];
  mockHlsState.subtitleTracks = [
    { name: "Español", lang: "es" },
    { name: "English", lang: "en" },
  ];
  mockHlsState.instances = [];
  mockHlsState.currentLevel = 2;
  mockHlsState.latency = 12.5;
  mockHlsState.liveSyncPosition = 42;
  mockHlsState.bandwidthEstimate = 1_500_000;
}

export class MockHls {
  static isSupported = () => mockHlsState.supported;
  static Events = EVENTS;
  static ErrorTypes = ERROR_TYPES;

  config: Record<string, unknown>;
  handlers = new Map<string, Handler[]>();
  levels: MockLevel[];
  audioTracks: MockTrack[];
  subtitleTracks: MockTrack[];
  bandwidthEstimate = mockHlsState.bandwidthEstimate;
  latency = mockHlsState.latency;
  liveSyncPosition = mockHlsState.liveSyncPosition;
  destroyed = false;
  private _currentLevel: number;
  private _nextLevel: number;
  private _audioTrack = 0;
  private _subtitleTrack = -1;
  private _subtitleDisplay = false;

  loadSource = vi.fn();
  attachMedia = vi.fn();
  destroy = vi.fn(() => {
    this.destroyed = true;
  });
  recoverMediaError = vi.fn();
  startLoad = vi.fn();
  stopLoad = vi.fn();
  nextLevelAssignments: number[] = [];
  currentLevelAssignments: number[] = [];
  audioTrackAssignments: number[] = [];
  subtitleTrackAssignments: number[] = [];
  subtitleDisplayAssignments: boolean[] = [];

  constructor(config: Record<string, unknown> = {}) {
    this.config = config;
    this.levels = mockHlsState.levels.map((level) => ({ ...level }));
    this.audioTracks = mockHlsState.audioTracks.map((track) => ({ ...track }));
    this.subtitleTracks = mockHlsState.subtitleTracks.map((track) => ({ ...track }));
    this._nextLevel = mockHlsState.currentLevel;
    this._currentLevel = mockHlsState.currentLevel;
    mockHlsState.instances.push(this);
  }

  get currentLevel(): number {
    return this._currentLevel;
  }

  set currentLevel(value: number) {
    this._currentLevel = value;
    this.currentLevelAssignments.push(value);
  }

  get nextLevel(): number {
    return this._nextLevel;
  }

  set nextLevel(value: number) {
    this._nextLevel = value;
    this.nextLevelAssignments.push(value);
  }

  get audioTrack(): number {
    return this._audioTrack;
  }

  set audioTrack(value: number) {
    this._audioTrack = value;
    this.audioTrackAssignments.push(value);
    this.emit(EVENTS.AUDIO_TRACK_SWITCHED, { id: value });
  }

  get subtitleTrack(): number {
    return this._subtitleTrack;
  }

  set subtitleTrack(value: number) {
    this._subtitleTrack = value;
    this.subtitleTrackAssignments.push(value);
    this.emit(EVENTS.SUBTITLE_TRACK_SWITCH, { id: value });
  }

  get subtitleDisplay(): boolean {
    return this._subtitleDisplay;
  }

  set subtitleDisplay(value: boolean) {
    this._subtitleDisplay = value;
    this.subtitleDisplayAssignments.push(value);
  }

  on(event: string, handler: Handler): void {
    const list = this.handlers.get(event) ?? [];
    list.push(handler);
    this.handlers.set(event, list);
  }

  emit(event: string, data: Record<string, unknown> = {}): void {
    for (const handler of this.handlers.get(event) ?? []) {
      handler(event, data);
    }
  }

  completeManifest(): void {
    this.emit(EVENTS.MANIFEST_PARSED, { levels: this.levels });
    this.emit(EVENTS.AUDIO_TRACKS_UPDATED, { audioTracks: this.audioTracks });
    this.emit(EVENTS.SUBTITLE_TRACKS_UPDATED, { subtitleTracks: this.subtitleTracks });
  }
}

export const hlsEvents = EVENTS;
export const hlsErrorTypes = ERROR_TYPES;
