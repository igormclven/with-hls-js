import { describe, expect, it } from "vitest";

import {
  ERROR_TYPES,
  MEDIA_RECOVERY_WINDOW_MS,
  decideRecovery,
  describeHlsError,
  describeLoadFailure,
  describeNativeError,
  describeUnsupported,
} from "@/lib/player/errors";

describe("errores y recuperación", () => {
  it("describe errores conocidos de red con pistas concretas", () => {
    const error = describeHlsError({
      type: ERROR_TYPES.NETWORK,
      details: "fragLoadError",
      fatal: true,
      response: { code: 404 },
    });
    expect(error.title).toContain("404");
    expect(error.hint).toContain("no existe");
    expect(error.detail).toContain("fragLoadError");
    expect(error.fatal).toBe(true);

    const forbidden = describeHlsError({
      type: ERROR_TYPES.NETWORK,
      details: "manifestLoadError",
      response: { code: 403 },
    });
    expect(forbidden.title).toContain("403");
    expect(forbidden.hint).toContain("firmada");

    const cors = describeHlsError({
      type: ERROR_TYPES.NETWORK,
      details: "manifestLoadError",
      fatal: true,
    });
    expect(cors.hint).toContain("CORS");
  });

  it("traduce errores de códecs, subtítulos y DRM", () => {
    expect(
      describeHlsError({ type: ERROR_TYPES.MEDIA, details: "bufferAddCodecError" }).title,
    ).toContain("Códec");
    expect(
      describeHlsError({ type: ERROR_TYPES.MEDIA, details: "bufferStalledError" }).title,
    ).toContain("detenido");
    expect(
      describeHlsError({ type: ERROR_TYPES.KEY_SYSTEM, details: "keySystemError" }).hint,
    ).toContain("DRM");
    expect(
      describeHlsError({ type: ERROR_TYPES.NETWORK, details: "subtitleTrackLoadError" }).hint,
    ).toContain("subtítulos");
  });

  it("usa mensajes de respaldo para detalles desconocidos", () => {
    const network = describeHlsError({
      type: ERROR_TYPES.NETWORK,
      details: "inventado",
      fatal: true,
    });
    expect(network.title).toBe("Error de red");
    expect(network.detail).toBe("inventado");
    const other = describeHlsError({ type: "otro", fatal: false });
    expect(other.title).toBe("Error de HLS.js");
    expect(other.fatal).toBe(false);
  });

  it("ignora errores no fatales y limita la recuperación de medios", () => {
    expect(decideRecovery({ type: ERROR_TYPES.NETWORK, fatal: false }, null, 100_000)).toBe(
      "ignore",
    );
    expect(decideRecovery({ type: ERROR_TYPES.MEDIA, fatal: true }, null, 100_000)).toBe(
      "recover-media",
    );
    expect(
      decideRecovery(
        { type: ERROR_TYPES.MEDIA, fatal: true },
        100_000,
        100_000 + MEDIA_RECOVERY_WINDOW_MS - 1,
      ),
    ).toBe("show-error");
    expect(
      decideRecovery(
        { type: ERROR_TYPES.MEDIA, fatal: true },
        100_000,
        100_000 + MEDIA_RECOVERY_WINDOW_MS,
      ),
    ).toBe("recover-media");
    expect(decideRecovery({ type: ERROR_TYPES.NETWORK, fatal: true }, null, 100_000)).toBe(
      "show-error",
    );
    expect(decideRecovery({ type: ERROR_TYPES.KEY_SYSTEM, fatal: true }, null, 100_000)).toBe(
      "show-error",
    );
  });

  it("describe incompatibilidad, fallos nativos y fallos al cargar el motor", () => {
    expect(describeUnsupported().title).toContain("no puede reproducir HLS");
    expect(describeUnsupported().type).toBe("unsupported");
    expect(describeNativeError(1).title).toContain("interrumpida");
    expect(describeNativeError(2).title).toContain("red");
    expect(describeNativeError(3).title).toContain("decodificar");
    expect(describeNativeError(4).title).toContain("Formato");
    expect(describeNativeError(undefined).type).toBe("native");
    expect(describeLoadFailure(new Error("chunk caído")).detail).toBe("chunk caído");
    expect(describeLoadFailure("texto").detail).toBe("Error desconocido");
  });
});
