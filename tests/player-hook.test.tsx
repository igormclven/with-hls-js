import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useHlsPlayer, type HlsPlayerController } from "@/components/player/use-hls-player";
import { DEFAULT_PLAYER_CONFIG } from "@/lib/player/config";
import { DEMO_SOURCE, LIVE_SOURCE } from "@/lib/player/sources";
import type { PlayerConfig } from "@/lib/player/types";

import { hlsErrorTypes, hlsEvents, mockHlsState, resetMockHls } from "./helpers/mock-hls";

vi.mock("hls.js", async () => {
  const helper = await import("./helpers/mock-hls");
  return { default: helper.MockHls };
});

function Harness({
  config,
  onPlayer,
}: {
  config?: PlayerConfig;
  onPlayer: (player: HlsPlayerController) => void;
}) {
  const player = useHlsPlayer({ config });
  onPlayer(player);
  return (
    <video data-testid="video" ref={player.videoRef}>
      <track kind="captions" />
    </video>
  );
}

function setup(config?: PlayerConfig) {
  let current!: HlsPlayerController;
  const view = render(
    <Harness
      config={config}
      onPlayer={(player) => {
        current = player;
      }}
    />,
  );
  return {
    view,
    get player() {
      return current;
    },
    get video() {
      return view.getByTestId("video") as HTMLVideoElement;
    },
  };
}

async function loadAndParse(player: HlsPlayerController, source = DEMO_SOURCE) {
  await act(async () => {
    player.load(source);
  });
  await waitFor(() => expect(mockHlsState.instances).toHaveLength(1));
  const instance = mockHlsState.instances[0]!;
  act(() => {
    instance.completeManifest();
  });
  return instance;
}

describe("useHlsPlayer", () => {
  beforeEach(() => {
    resetMockHls();
  });

  it("no crea nada hasta cargar y configura HLS.js con la opción del worker", async () => {
    const app = setup();
    const { video } = app;
    expect(app.player.status).toBe("idle");
    expect(mockHlsState.instances).toHaveLength(0);
    expect(app.player.levels).toEqual([]);

    await act(async () => {
      app.player.load(DEMO_SOURCE);
    });
    await waitFor(() => expect(mockHlsState.instances).toHaveLength(1));

    const instance = mockHlsState.instances[0]!;
    expect(app.player.status).toBe("loading");
    expect(app.player.engine).toBe("hls");
    expect(instance.config).toMatchObject({
      maxBufferLength: 30,
      backBufferLength: Number.POSITIVE_INFINITY,
      enableWorker: true,
      lowLatencyMode: true,
      workerPath: "/vendor/hls.worker.js",
    });
    expect(instance.loadSource).toHaveBeenCalledWith(DEMO_SOURCE.url);
    expect(instance.attachMedia).toHaveBeenCalledWith(video);
  });

  it("puebla niveles y pistas con el manifiesto y activa subtítulos en español", async () => {
    const app = setup();
    const instance = await loadAndParse(app.player);

    expect(app.player.status).toBe("ready");
    expect(app.player.levels.map((level) => level.height)).toEqual([360, 480, 720]);
    expect(app.player.activeLevel).toBe(2);
    expect(app.player.selectedLevel).toBeNull();
    expect(app.player.audioTracks).toHaveLength(2);
    expect(app.player.audioTrackIndex).toBe(0);
    expect(app.player.subtitleTracks).toHaveLength(2);
    expect(app.player.subtitleTrackIndex).toBe(0);
    expect(instance.subtitleTrackAssignments).toContain(0);
    expect(instance.subtitleDisplay).toBe(true);
    expect(app.player.logs.map((log) => log.name)).toEqual(
      expect.arrayContaining(["Carga", "Manifiesto", "Audio", "Subtítulos"]),
    );
  });

  it("cambia calidad, audio, subtítulos y velocidad", async () => {
    const app = setup();
    const { video } = app;
    const instance = await loadAndParse(app.player);

    act(() => app.player.setQuality(1));
    expect(instance.currentLevelAssignments).toContain(1);
    expect(app.player.selectedLevel).toBe(1);
    act(() => instance.emit(hlsEvents.LEVEL_SWITCHED, { level: 1 }));
    expect(app.player.activeLevel).toBe(1);

    act(() => app.player.setQuality(null));
    expect(instance.currentLevelAssignments).toContain(-1);
    expect(app.player.selectedLevel).toBeNull();

    act(() => app.player.setAudioTrack(1));
    expect(instance.audioTrackAssignments).toContain(1);
    expect(app.player.audioTrackIndex).toBe(1);

    act(() => app.player.setSubtitleTrack(1));
    expect(instance.subtitleTrackAssignments).toContain(1);
    expect(app.player.subtitleTrackIndex).toBe(1);
    expect(instance.subtitleDisplay).toBe(true);

    act(() => app.player.setSubtitleTrack(-1));
    expect(instance.subtitleTrackAssignments).toContain(-1);
    expect(app.player.subtitleTrackIndex).toBe(-1);
    expect(instance.subtitleDisplay).toBe(false);

    act(() => app.player.setPlaybackRate(1.5));
    expect(app.player.rate).toBe(1.5);
    expect(video.playbackRate).toBe(1.5);
  });

  it("sigue los eventos de reproducción del elemento vídeo", async () => {
    const app = setup();
    const { video } = app;
    await loadAndParse(app.player);

    act(() => {
      video.dispatchEvent(new Event("play"));
    });
    expect(app.player.status).toBe("playing");
    act(() => {
      video.dispatchEvent(new Event("waiting"));
    });
    expect(app.player.status).toBe("buffering");
    act(() => {
      video.dispatchEvent(new Event("playing"));
    });
    expect(app.player.status).toBe("playing");
    act(() => {
      video.dispatchEvent(new Event("pause"));
    });
    expect(app.player.status).toBe("paused");
    act(() => {
      video.dispatchEvent(new Event("ended"));
    });
    expect(app.player.status).toBe("ended");
  });

  it("destruye el motor y limpia el vídeo al desmontar", async () => {
    const app = setup();
    const { video, view } = app;
    const instance = await loadAndParse(app.player);
    video.src = "blob:anterior";

    view.unmount();
    expect(instance.destroy).toHaveBeenCalledTimes(1);
    expect(video.hasAttribute("src")).toBe(false);
  });

  it("destruye la instancia anterior al cambiar de fuente", async () => {
    const app = setup();
    const first = await loadAndParse(app.player);

    await act(async () => {
      app.player.load(LIVE_SOURCE);
    });
    await waitFor(() => expect(mockHlsState.instances).toHaveLength(2));
    const second = mockHlsState.instances[1]!;

    expect(first.destroy).toHaveBeenCalledTimes(1);
    expect(second.loadSource).toHaveBeenCalledWith(LIVE_SOURCE.url);
    act(() => second.completeManifest());
    expect(app.player.currentSource?.id).toBe(LIVE_SOURCE.id);
    expect(app.player.levels).toHaveLength(3);
  });

  it("ignora una carga que termina después de desmontar", async () => {
    const app = setup();
    const { view } = app;
    act(() => {
      app.player.load(DEMO_SOURCE);
    });
    view.unmount();
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockHlsState.instances).toHaveLength(0);
  });

  it("recarga con nueva configuración conservando la fuente y la posición", async () => {
    const app = setup();
    const { video } = app;
    const first = await loadAndParse(app.player);
    Object.defineProperty(video, "currentTime", { configurable: true, writable: true, value: 12 });
    act(() => {
      video.dispatchEvent(new Event("timeupdate"));
    });

    await act(async () => {
      app.player.reload({ ...DEFAULT_PLAYER_CONFIG, maxBufferLength: 45 });
    });
    await waitFor(() => expect(mockHlsState.instances).toHaveLength(2));
    const second = mockHlsState.instances[1]!;
    expect(first.destroy).toHaveBeenCalledTimes(1);
    expect(second.config).toMatchObject({ maxBufferLength: 45, startPosition: 12 });
    expect(second.loadSource).toHaveBeenCalledWith(DEMO_SOURCE.url);
  });

  it("registra errores no fatales sin interrumpir la reproducción", async () => {
    const app = setup();
    const instance = await loadAndParse(app.player);

    act(() => {
      instance.emit(hlsEvents.ERROR, {
        fatal: false,
        type: hlsErrorTypes.NETWORK_ERROR,
        details: "fragLoadTimeOut",
      });
    });
    expect(app.player.status).toBe("ready");
    expect(app.player.error).toBeNull();
    expect(app.player.logs.at(-1)).toMatchObject({
      level: "warn",
      name: "Un fragmento de vídeo tardó demasiado en responder",
    });
  });

  it("recupera una vez un error de medios fatal y falla si se repite", async () => {
    const app = setup();
    const instance = await loadAndParse(app.player);

    act(() => {
      instance.emit(hlsEvents.ERROR, {
        fatal: true,
        type: hlsErrorTypes.MEDIA_ERROR,
        details: "bufferStalledError",
      });
    });
    expect(instance.recoverMediaError).toHaveBeenCalledTimes(1);
    expect(instance.destroy).not.toHaveBeenCalled();
    expect(app.player.error).toBeNull();
    expect(app.player.status).toBe("buffering");

    act(() => {
      instance.emit(hlsEvents.ERROR, {
        fatal: true,
        type: hlsErrorTypes.MEDIA_ERROR,
        details: "bufferStalledError",
      });
    });
    expect(instance.recoverMediaError).toHaveBeenCalledTimes(1);
    expect(instance.destroy).toHaveBeenCalledTimes(1);
    expect(app.player.status).toBe("error");
    expect(app.player.error?.title).toContain("detenido");
  });

  it("muestra el error de red fatal y permite reintentar con una instancia nueva", async () => {
    const app = setup();
    const instance = await loadAndParse(app.player);

    act(() => {
      instance.emit(hlsEvents.ERROR, {
        fatal: true,
        type: hlsErrorTypes.NETWORK_ERROR,
        details: "fragLoadError",
        response: { code: 404 },
      });
    });
    expect(app.player.status).toBe("error");
    expect(app.player.error?.title).toContain("404");
    expect(instance.destroy).toHaveBeenCalledTimes(1);

    await act(async () => {
      app.player.retry();
    });
    await waitFor(() => expect(mockHlsState.instances).toHaveLength(2));
    expect(app.player.status).toBe("loading");
    expect(app.player.error).toBeNull();
    expect(mockHlsState.instances[1]!.loadSource).toHaveBeenCalledWith(DEMO_SOURCE.url);
  });

  it("muestra un aviso visible si no hay MSE ni HLS nativo", async () => {
    mockHlsState.supported = false;
    const app = setup();
    await act(async () => {
      app.player.load(DEMO_SOURCE);
    });
    await waitFor(() => expect(app.player.status).toBe("unsupported"));
    expect(app.player.error?.title).toContain("no puede reproducir HLS");
    expect(mockHlsState.instances).toHaveLength(0);
  });

  it("usa el motor nativo cuando HLS.js no está disponible pero el navegador soporta HLS", async () => {
    mockHlsState.supported = false;
    const app = setup();
    const { video, view } = app;
    const playSpy = vi.spyOn(video, "canPlayType").mockReturnValue("maybe");

    await act(async () => {
      app.player.load(DEMO_SOURCE);
    });
    await waitFor(() => expect(app.player.engine).toBe("native"));
    expect(video.getAttribute("src")).toBe(DEMO_SOURCE.url);
    expect(app.player.status).toBe("loading");

    act(() => {
      video.dispatchEvent(new Event("loadedmetadata"));
    });
    expect(app.player.status).toBe("ready");
    expect(playSpy).toHaveBeenCalledWith("application/vnd.apple.mpegurl");

    view.unmount();
    expect(video.hasAttribute("src")).toBe(false);
  });

  it("limita la consola a 200 entradas y se puede vaciar", async () => {
    const app = setup();
    const instance = await loadAndParse(app.player);
    act(() => {
      for (let index = 0; index < 205; index += 1) {
        instance.emit(hlsEvents.ERROR, {
          fatal: false,
          type: hlsErrorTypes.NETWORK_ERROR,
          details: "fragLoadTimeOut",
        });
      }
    });
    expect(app.player.logs).toHaveLength(200);
    act(() => app.player.clearLogs());
    expect(app.player.logs).toHaveLength(0);
  });

  it("salta al borde en vivo con liveSyncPosition", async () => {
    const app = setup();
    const { video } = app;
    const instance = await loadAndParse(app.player, LIVE_SOURCE);
    expect(app.player.currentSource?.kind).toBe("live");
    act(() => app.player.seekToLive());
    expect(video.currentTime).toBe(42);
    expect(instance.liveSyncPosition).toBe(42);
  });

  it("destruye la primera instancia si se cambia de fuente justo antes de desmontar", async () => {
    const app = setup();
    const { view } = app;
    const instance = await loadAndParse(app.player);
    act(() => {
      app.player.load(DEMO_SOURCE);
    });
    view.unmount();
    expect(instance.destroy).toHaveBeenCalled();
  });
});
