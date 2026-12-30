"use client";

import type Hls from "hls.js";
import { useCallback, useEffect, useRef, useState } from "react";

import { DEFAULT_PLAYER_CONFIG, toHlsJsConfig } from "@/lib/player/config";
import {
  describeHlsError,
  describeLoadFailure,
  describeNativeError,
  describeUnsupported,
  decideRecovery,
  type HlsErrorLike,
} from "@/lib/player/errors";
import { computeBufferAhead, getSeekableRange } from "@/lib/player/format";
import type {
  AudioTrackInfo,
  EngineKind,
  LoadOptions,
  LogLevel,
  MediaSourceInfo,
  PlayerConfig,
  PlayerErrorInfo,
  PlayerLogEntry,
  PlayerStatus,
  PlayerTelemetry,
  QualityLevel,
  SubtitleTrackInfo,
} from "@/lib/player/types";
import { redactUrl } from "@/lib/player/url";

export const MAX_LOG_ENTRIES = 200;

const EMPTY_TELEMETRY: PlayerTelemetry = {
  bufferAhead: 0,
  currentTime: 0,
  duration: 0,
  seekableStart: 0,
  seekableEnd: 0,
  liveLatency: null,
  liveSyncPosition: null,
  bandwidthEstimate: null,
  droppedFrames: null,
  totalFrames: null,
  videoWidth: 0,
  videoHeight: 0,
};

function mapLevels(hls: Hls): QualityLevel[] {
  return hls.levels.map((level, index) => ({
    index,
    width: level.width ?? 0,
    height: level.height ?? 0,
    bitrate: level.bitrate ?? 0,
    name: level.name ?? "",
  }));
}

function mapAudioTracks(hls: Hls): AudioTrackInfo[] {
  return hls.audioTracks.map((track, index) => ({
    index,
    name: track.name || track.lang || `Pista ${index + 1}`,
    lang: track.lang || "",
  }));
}

function mapSubtitleTracks(hls: Hls): SubtitleTrackInfo[] {
  return hls.subtitleTracks.map((track, index) => ({
    index,
    name: track.name || track.lang || `Subtítulos ${index + 1}`,
    lang: track.lang || "",
  }));
}

function defaultSubtitleIndex(tracks: SubtitleTrackInfo[]): number {
  const preferred = tracks.find((track) => track.lang.toLowerCase().startsWith("es"));
  return preferred ? preferred.index : -1;
}

export interface UseHlsPlayerOptions {
  config?: PlayerConfig;
}

export function useHlsPlayer(options: UseHlsPlayerOptions = {}) {
  const configRef = useRef<PlayerConfig>(options.config ?? DEFAULT_PLAYER_CONFIG);
  useEffect(() => {
    configRef.current = options.config ?? DEFAULT_PLAYER_CONFIG;
  }, [options.config]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const activeEngineRef = useRef<EngineKind | null>(null);
  const currentSourceRef = useRef<MediaSourceInfo | null>(null);
  const sessionRef = useRef(0);
  const lastTimeRef = useRef(0);
  const lastPlayingRef = useRef(false);
  const lastMediaRecoveryRef = useRef<number | null>(null);
  const rateRef = useRef(1);
  const subtitlesLockedRef = useRef(false);
  const subtitleTimerRef = useRef<number | null>(null);
  const logIdRef = useRef(0);
  const pendingNativeResumeRef = useRef<{
    position: number;
    autoplay: boolean;
    token: number;
  } | null>(null);

  const [currentSource, setCurrentSource] = useState<MediaSourceInfo | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [engine, setEngine] = useState<EngineKind | null>(null);
  const [error, setError] = useState<PlayerErrorInfo | null>(null);
  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const [activeLevel, setActiveLevel] = useState<number | null>(null);
  const [audioTracks, setAudioTracks] = useState<AudioTrackInfo[]>([]);
  const [audioTrackIndex, setAudioTrackIndex] = useState(-1);
  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrackInfo[]>([]);
  const [subtitleTrackIndex, setSubtitleTrackIndex] = useState(-1);
  const [rate, setRate] = useState(1);
  const [telemetry, setTelemetry] = useState<PlayerTelemetry>(EMPTY_TELEMETRY);
  const [logs, setLogs] = useState<PlayerLogEntry[]>([]);

  const pushLog = useCallback((level: LogLevel, name: string, detail: string) => {
    logIdRef.current += 1;
    const entry: PlayerLogEntry = {
      id: logIdRef.current,
      time: Date.now(),
      level,
      name,
      detail,
    };
    setLogs((previous) => {
      const next = [...previous, entry];
      return next.length > MAX_LOG_ENTRIES ? next.slice(next.length - MAX_LOG_ENTRIES) : next;
    });
  }, []);

  const updateTelemetry = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const hls = hlsRef.current;
    const source = currentSourceRef.current;
    const seekable = getSeekableRange(video.seekable);

    let bandwidthEstimate: number | null = null;
    let liveLatency: number | null = null;
    let liveSyncPosition: number | null = null;

    if (hls) {
      const estimate = hls.bandwidthEstimate;
      if (typeof estimate === "number" && Number.isFinite(estimate) && estimate > 0) {
        bandwidthEstimate = estimate;
      }
      if (source?.kind === "live") {
        const latency = hls.latency;
        if (typeof latency === "number" && Number.isFinite(latency)) {
          liveLatency = Math.max(0, latency);
        }
        const sync = hls.liveSyncPosition;
        if (typeof sync === "number" && Number.isFinite(sync)) {
          liveSyncPosition = sync;
        }
      }
    }

    let quality: VideoPlaybackQuality | null = null;
    try {
      if (typeof video.getVideoPlaybackQuality === "function") {
        quality = video.getVideoPlaybackQuality();
      }
    } catch {
      quality = null;
    }

    const currentTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    const duration = Number.isFinite(video.duration) ? video.duration : Number.POSITIVE_INFINITY;

    if (
      activeEngineRef.current &&
      currentTime > 0 &&
      Number.isFinite(duration) &&
      currentTime < duration - 0.5
    ) {
      lastTimeRef.current = currentTime;
    }

    setTelemetry({
      bufferAhead: computeBufferAhead(video.buffered, currentTime),
      currentTime,
      duration,
      seekableStart: seekable.start,
      seekableEnd: seekable.end,
      liveLatency,
      liveSyncPosition,
      bandwidthEstimate,
      droppedFrames: quality ? quality.droppedVideoFrames : null,
      totalFrames: quality ? quality.totalVideoFrames : null,
      videoWidth: video.videoWidth || 0,
      videoHeight: video.videoHeight || 0,
    });
  }, []);

  const disposeEngine = useCallback((videoOverride?: HTMLVideoElement | null) => {
    sessionRef.current += 1;
    pendingNativeResumeRef.current = null;
    if (subtitleTimerRef.current !== null) {
      window.clearTimeout(subtitleTimerRef.current);
      subtitleTimerRef.current = null;
    }

    const hls = hlsRef.current;
    hlsRef.current = null;
    activeEngineRef.current = null;

    if (hls) {
      try {
        hls.destroy();
      } catch {
        // Un motor ya destruido no debe impedir la limpieza del elemento vídeo.
      }
    }

    const video = videoOverride ?? videoRef.current;
    if (video) {
      try {
        video.pause();
      } catch {
        // Algunos entornos de prueba no implementan pause().
      }
      video.removeAttribute("src");
      try {
        video.load();
      } catch {
        // jsdom no implementa load(); en navegador siempre existe.
      }
    }
  }, []);

  const startLoad = useCallback(
    async (source: MediaSourceInfo, loadOptions: LoadOptions = {}) => {
      const video = videoRef.current;
      if (!video) return;

      const config = loadOptions.config ?? configRef.current;
      const resumeAt =
        source.kind === "vod" &&
        typeof loadOptions.resumeAt === "number" &&
        loadOptions.resumeAt > 1
          ? loadOptions.resumeAt
          : 0;
      const resumePlaying = Boolean(loadOptions.resumePlaying);

      disposeEngine();
      const token = sessionRef.current;

      currentSourceRef.current = source;
      lastTimeRef.current = resumeAt;
      lastPlayingRef.current = resumePlaying;
      lastMediaRecoveryRef.current = null;
      subtitlesLockedRef.current = false;

      setCurrentSource(source);
      setStatus("loading");
      setEngine(null);
      setError(null);
      setLevels([]);
      setSelectedLevel(null);
      setActiveLevel(null);
      setAudioTracks([]);
      setAudioTrackIndex(-1);
      setSubtitleTracks([]);
      setSubtitleTrackIndex(-1);
      setTelemetry(EMPTY_TELEMETRY);
      setRate(rateRef.current);
      video.playbackRate = rateRef.current;

      pushLog(
        "info",
        "Carga",
        `${loadOptions.reason ?? "Iniciando"} «${source.title}» · ${redactUrl(source.url)}`,
      );

      let HlsClass: typeof import("hls.js").default;
      try {
        const hlsModule = await import("hls.js");
        HlsClass = hlsModule.default;
      } catch (loadError) {
        if (token !== sessionRef.current) return;
        const info = describeLoadFailure(loadError);
        setError(info);
        setStatus("error");
        pushLog("error", info.title, info.detail);
        return;
      }

      if (token !== sessionRef.current) return;

      const nativeSupported = video.canPlayType("application/vnd.apple.mpegurl") !== "";

      if (HlsClass.isSupported()) {
        const hls = new HlsClass(toHlsJsConfig(config, { startPosition: resumeAt || undefined }));
        hlsRef.current = hls;
        activeEngineRef.current = "hls";
        setEngine("hls");

        const fail = (info: PlayerErrorInfo) => {
          if (token !== sessionRef.current) return;
          disposeEngine();
          setError(info);
          setStatus("error");
          pushLog("error", info.title, info.detail);
        };

        let audioLogged = false;

        const applySubtitleTracks = () => {
          const nextSubtitles = mapSubtitleTracks(hls);
          setSubtitleTracks(nextSubtitles);
          if (subtitlesLockedRef.current || nextSubtitles.length === 0) return;

          subtitlesLockedRef.current = true;
          const preferredSubtitle = defaultSubtitleIndex(nextSubtitles);
          setSubtitleTrackIndex(preferredSubtitle);

          // En WebKit, activar un subtítulo justo al crearse los textTracks puede
          // hacer que el polling interno de HLS.js lo revierta a -1. Aplicamos
          // la selección de inmediato y la reforzamos una vez asentados los tracks.
          const activateSubtitle = () => {
            if (token !== sessionRef.current || hlsRef.current !== hls) return;
            hls.subtitleDisplay = preferredSubtitle >= 0;
            hls.subtitleTrack = preferredSubtitle;
          };
          activateSubtitle();
          if (preferredSubtitle >= 0) {
            subtitleTimerRef.current = window.setTimeout(() => {
              subtitleTimerRef.current = null;
              if (subtitlesLockedRef.current) activateSubtitle();
            }, 120);
          }

          if (preferredSubtitle >= 0) {
            const track = nextSubtitles[preferredSubtitle];
            pushLog(
              "info",
              "Subtítulos",
              `${nextSubtitles.length} pista(s) · automático: ${track?.name ?? "Español"}`,
            );
          } else {
            pushLog("info", "Subtítulos", `${nextSubtitles.length} pista(s) disponibles`);
          }
        };

        hls.on(HlsClass.Events.MANIFEST_PARSED, () => {
          if (token !== sessionRef.current || hlsRef.current !== hls) return;
          const nextLevels = mapLevels(hls);
          const nextAudio = mapAudioTracks(hls);

          setLevels(nextLevels);
          setActiveLevel(hls.currentLevel >= 0 ? hls.currentLevel : null);
          setSelectedLevel(null);
          setAudioTracks(nextAudio);
          if (nextAudio.length > 0) {
            audioLogged = true;
            setAudioTrackIndex(hls.audioTrack >= 0 ? hls.audioTrack : (nextAudio[0]?.index ?? -1));
            pushLog("info", "Audio", `${nextAudio.length} pista(s) disponibles`);
          }
          applySubtitleTracks();

          setStatus((previous) =>
            previous === "playing" || previous === "buffering" ? previous : "ready",
          );
          pushLog("info", "Manifiesto", `${nextLevels.length} calidades disponibles`);
          updateTelemetry();

          if (resumePlaying) {
            void video.play().catch(() => {
              if (token === sessionRef.current) setStatus("ready");
            });
          }
        });

        hls.on(HlsClass.Events.LEVEL_SWITCHED, (_event, data) => {
          if (token !== sessionRef.current) return;
          setActiveLevel(data.level);
          const level = hls.levels[data.level];
          if (level) {
            pushLog(
              "info",
              "Calidad",
              `${level.height ? `${level.height}p` : "Nivel"} · ${Math.round((level.bitrate ?? 0) / 1000)} kbps`,
            );
          }
          updateTelemetry();
        });

        hls.on(HlsClass.Events.AUDIO_TRACKS_UPDATED, () => {
          if (token !== sessionRef.current) return;
          const nextAudio = mapAudioTracks(hls);
          setAudioTracks(nextAudio);
          setAudioTrackIndex(hls.audioTrack >= 0 ? hls.audioTrack : (nextAudio[0]?.index ?? -1));
          if (nextAudio.length > 0 && !audioLogged) {
            audioLogged = true;
            pushLog("info", "Audio", `${nextAudio.length} pista(s) disponibles`);
          }
        });

        hls.on(HlsClass.Events.AUDIO_TRACK_SWITCHED, (_event, data) => {
          if (token !== sessionRef.current) return;
          setAudioTrackIndex(data.id);
        });

        hls.on(HlsClass.Events.SUBTITLE_TRACKS_UPDATED, () => {
          if (token !== sessionRef.current) return;
          applySubtitleTracks();
        });

        hls.on(HlsClass.Events.ERROR, (_event, data) => {
          if (token !== sessionRef.current) return;

          const raw: HlsErrorLike = {
            type: String(data.type),
            details: data.details !== undefined ? String(data.details) : undefined,
            fatal: data.fatal,
            reason: typeof data.reason === "string" ? data.reason : undefined,
            response:
              data.response && typeof data.response.code === "number"
                ? { code: data.response.code, text: data.response.text }
                : undefined,
          };

          const info = describeHlsError(raw);
          const action = decideRecovery(raw, lastMediaRecoveryRef.current, Date.now());

          if (action === "ignore") {
            pushLog("warn", info.title, info.detail);
            return;
          }

          if (action === "recover-media") {
            lastMediaRecoveryRef.current = Date.now();
            pushLog("warn", "Recuperando reproducción", "Regenerando el MediaSource una sola vez…");
            setStatus("buffering");
            hls.recoverMediaError();
            return;
          }

          fail(info);
        });

        hls.loadSource(source.url);
        hls.attachMedia(video);
        return;
      }

      if (nativeSupported) {
        activeEngineRef.current = "native";
        setEngine("native");
        pendingNativeResumeRef.current = { position: resumeAt, autoplay: resumePlaying, token };
        video.src = source.url;
        video.load();
        pushLog(
          "info",
          "Motor nativo",
          "HLS.js no está disponible; se usa la reproducción HLS nativa.",
        );
        return;
      }

      const info = describeUnsupported();
      setError(info);
      setStatus("unsupported");
      pushLog("error", info.title, info.detail);
    },
    [disposeEngine, pushLog, updateTelemetry],
  );

  const load = useCallback(
    (source: MediaSourceInfo) => {
      void startLoad(source, { config: configRef.current, reason: "Cargando" });
    },
    [startLoad],
  );

  const reload = useCallback(
    (nextConfig?: PlayerConfig, reason = "Recargando con la nueva configuración:") => {
      const source = currentSourceRef.current;
      if (!source) return;
      const config = nextConfig ?? configRef.current;
      configRef.current = config;
      void startLoad(source, {
        config,
        reason,
        resumeAt: source.kind === "vod" ? lastTimeRef.current : 0,
        resumePlaying: lastPlayingRef.current,
      });
    },
    [startLoad],
  );

  const retry = useCallback(() => {
    const source = currentSourceRef.current;
    if (!source) return;
    void startLoad(source, {
      config: configRef.current,
      reason: "Reintentando",
      resumeAt: source.kind === "vod" ? lastTimeRef.current : 0,
      resumePlaying: lastPlayingRef.current,
    });
  }, [startLoad]);

  const setQuality = useCallback(
    (levelIndex: number | null) => {
      const hls = hlsRef.current;
      if (!hls) return;
      if (levelIndex === null) {
        hls.currentLevel = -1;
        setSelectedLevel(null);
        pushLog("info", "Calidad", "Selección automática (ABR)");
      } else {
        // currentLevel sustituye el búfer para que el cambio se vea de inmediato.
        hls.currentLevel = levelIndex;
        setSelectedLevel(levelIndex);
        const level = levels.find((item) => item.index === levelIndex);
        if (level)
          pushLog(
            "info",
            "Calidad",
            `Selección manual: ${level.height ? `${level.height}p` : level.name}`,
          );
      }
      updateTelemetry();
    },
    [levels, pushLog, updateTelemetry],
  );

  const setAudioTrack = useCallback(
    (index: number) => {
      const hls = hlsRef.current;
      if (!hls) return;
      hls.audioTrack = index;
      setAudioTrackIndex(index);
      const track = audioTracks.find((item) => item.index === index);
      pushLog("info", "Audio", track ? `Pista «${track.name}»` : `Pista ${index + 1}`);
    },
    [audioTracks, pushLog],
  );

  const setSubtitleTrack = useCallback(
    (index: number) => {
      const hls = hlsRef.current;
      if (!hls) return;
      subtitlesLockedRef.current = true;
      if (subtitleTimerRef.current !== null) {
        window.clearTimeout(subtitleTimerRef.current);
        subtitleTimerRef.current = null;
      }
      if (index < 0) {
        hls.subtitleDisplay = false;
        hls.subtitleTrack = -1;
        setSubtitleTrackIndex(-1);
        pushLog("info", "Subtítulos", "Desactivados");
      } else {
        hls.subtitleDisplay = true;
        hls.subtitleTrack = index;
        setSubtitleTrackIndex(index);
        const track = subtitleTracks.find((item) => item.index === index);
        pushLog("info", "Subtítulos", track ? `Pista «${track.name}»` : `Pista ${index + 1}`);
      }
    },
    [pushLog, subtitleTracks],
  );

  const setPlaybackRate = useCallback((nextRate: number) => {
    const video = videoRef.current;
    if (!video) return;
    const safeRate = Math.min(2, Math.max(0.25, nextRate));
    rateRef.current = safeRate;
    video.playbackRate = safeRate;
    setRate(safeRate);
  }, []);

  const seekToLive = useCallback(() => {
    const video = videoRef.current;
    const hls = hlsRef.current;
    if (!video || !hls) return;
    const target = hls.liveSyncPosition;
    const seekable = getSeekableRange(video.seekable);
    const fallback = seekable.end > 0 ? Math.max(seekable.start, seekable.end - 1) : 0;
    const nextTime = typeof target === "number" && Number.isFinite(target) ? target : fallback;
    if (nextTime > 0) video.currentTime = nextTime;
    pushLog("info", "Directo", "Saltando al borde en vivo");
    if (video.paused) {
      void video.play().catch(() => undefined);
    }
    updateTelemetry();
  }, [pushLog, updateTelemetry]);

  const clearLogs = useCallback(() => setLogs([]), []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => {
      if (!activeEngineRef.current) return;
      lastPlayingRef.current = true;
      setStatus("playing");
    };
    const onPlaying = () => {
      if (!activeEngineRef.current) return;
      lastPlayingRef.current = true;
      setStatus("playing");
    };
    const onPause = () => {
      if (!activeEngineRef.current || video.ended) return;
      lastPlayingRef.current = false;
      setStatus((previous) => {
        if (
          previous === "idle" ||
          previous === "loading" ||
          previous === "error" ||
          previous === "unsupported" ||
          previous === "ended"
        ) {
          return previous;
        }
        return "paused";
      });
    };
    const onWaiting = () => {
      if (!activeEngineRef.current) return;
      setStatus("buffering");
    };
    const onCanPlay = () => {
      setStatus((previous) =>
        previous === "loading" || previous === "buffering" ? "ready" : previous,
      );
      updateTelemetry();
    };
    const onEnded = () => {
      lastPlayingRef.current = false;
      lastTimeRef.current = 0;
      setStatus("ended");
      updateTelemetry();
    };
    const onRateChange = () => {
      rateRef.current = video.playbackRate;
      setRate(video.playbackRate);
    };
    const onTimeUpdate = () => {
      if (!activeEngineRef.current) return;
      const currentTime = video.currentTime;
      if (Number.isFinite(currentTime) && currentTime > 0) {
        lastTimeRef.current = currentTime;
      }
    };
    const onLoadedMetadata = () => {
      if (activeEngineRef.current === "native") {
        const pending = pendingNativeResumeRef.current;
        if (pending && pending.token === sessionRef.current) {
          pendingNativeResumeRef.current = null;
          if (pending.position > 1 && Number.isFinite(video.duration)) {
            video.currentTime = Math.min(pending.position, Math.max(0, video.duration - 1));
          }
          if (pending.autoplay) {
            void video.play().catch(() => setStatus("ready"));
          }
        }
        setStatus((previous) => (previous === "loading" ? "ready" : previous));
      }
      updateTelemetry();
    };
    const onVideoError = () => {
      if (activeEngineRef.current !== "native") return;
      const info = describeNativeError(video.error?.code);
      disposeEngine();
      setError(info);
      setStatus("error");
      pushLog("error", info.title, info.detail);
    };

    video.addEventListener("play", onPlay);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("pause", onPause);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("canplay", onCanPlay);
    video.addEventListener("ended", onEnded);
    video.addEventListener("ratechange", onRateChange);
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("error", onVideoError);

    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("canplay", onCanPlay);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("ratechange", onRateChange);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("error", onVideoError);
    };
  }, [disposeEngine, pushLog, updateTelemetry]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!activeEngineRef.current) return;
      updateTelemetry();
    }, 1000);
    return () => window.clearInterval(interval);
  }, [updateTelemetry]);

  useEffect(() => {
    const video = videoRef.current;
    return () => disposeEngine(video);
  }, [disposeEngine]);

  return {
    videoRef,
    currentSource,
    status,
    engine,
    error,
    levels,
    selectedLevel,
    activeLevel,
    audioTracks,
    audioTrackIndex,
    subtitleTracks,
    subtitleTrackIndex,
    rate,
    telemetry,
    logs,
    load,
    reload,
    retry,
    setQuality,
    setAudioTrack,
    setSubtitleTrack,
    setPlaybackRate,
    seekToLive,
    clearLogs,
  };
}

export type HlsPlayerController = ReturnType<typeof useHlsPlayer>;
