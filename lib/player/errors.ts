import type { PlayerErrorInfo } from "@/lib/player/types";

export const ERROR_TYPES = {
  NETWORK: "networkError",
  MEDIA: "mediaError",
  KEY_SYSTEM: "keySystemError",
  MUX: "muxError",
  OTHER: "otherError",
} as const;

export type ErrorRecoveryAction = "ignore" | "recover-media" | "show-error";

/** Evita reintentos de recuperación de medios en ráfaga. */
export const MEDIA_RECOVERY_WINDOW_MS = 5000;

export interface HlsErrorLike {
  type?: string;
  details?: string;
  fatal?: boolean;
  reason?: string;
  response?: { code?: number; text?: string };
}

const DETAIL_LABELS: Record<string, { title: string; hint: string }> = {
  manifestLoadError: {
    title: "No se pudo descargar el manifiesto",
    hint: "Comprueba la URL, que el archivo exista y que el servidor permita CORS desde este dominio.",
  },
  manifestLoadTimeOut: {
    title: "El manifiesto tardó demasiado en responder",
    hint: "Revisa la disponibilidad del servidor y vuelve a intentarlo.",
  },
  manifestParsingError: {
    title: "El manifiesto no es válido",
    hint: "La URL debe apuntar a un manifiesto HLS (.m3u8) válido y accesible.",
  },
  levelLoadError: {
    title: "No se pudo cargar una variante de calidad",
    hint: "Comprueba que las playlists de calidad sean accesibles y permitan CORS.",
  },
  levelLoadTimeOut: {
    title: "Una variante de calidad tardó demasiado en responder",
    hint: "La conexión con el servidor de medios es lenta o inestable.",
  },
  levelParsingError: {
    title: "Una playlist de calidad no es válida",
    hint: "El manifiesto maestro apunta a una playlist con errores de formato.",
  },
  levelEmptyError: {
    title: "Una variante de calidad está vacía",
    hint: "El manifiesto no contiene segmentos reproducibles para ese nivel.",
  },
  fragLoadError: {
    title: "No se pudo descargar un fragmento de vídeo",
    hint: "Revisa CORS, la disponibilidad del CDN y que los segmentos no hayan caducado.",
  },
  fragLoadTimeOut: {
    title: "Un fragmento de vídeo tardó demasiado en responder",
    hint: "La red es lenta o el servidor de medios no está respondiendo.",
  },
  fragParsingError: {
    title: "No se pudo interpretar un fragmento",
    hint: "El segmento está dañado o usa un formato que HLS.js no reconoce.",
  },
  fragDecryptError: {
    title: "No se pudo descifrar el contenido",
    hint: "La clave AES no está disponible o el formato de cifrado no es compatible.",
  },
  keyLoadError: {
    title: "No se pudo cargar la clave de descifrado",
    hint: "Comprueba que el servidor de claves permita CORS y que la clave siga vigente.",
  },
  bufferAppendError: {
    title: "El navegador no pudo añadir datos al búfer",
    hint: "Prueba otra fuente; el contenedor o los códecs pueden no ser compatibles.",
  },
  bufferAddCodecError: {
    title: "Códec no soportado por el navegador",
    hint: "Este navegador no puede decodificar el códec de vídeo o audio del stream. Prueba H.264/AAC o usa otro navegador.",
  },
  bufferIncompatibleCodecsError: {
    title: "Los códecs del stream son incompatibles",
    hint: "Las pistas de audio y vídeo no se pueden combinar en este navegador.",
  },
  bufferStalledError: {
    title: "La reproducción se ha detenido esperando datos",
    hint: "HLS.js intentará recuperarse; si persiste, pulsa Reintentar.",
  },
  audioTrackLoadError: {
    title: "No se pudo cargar la pista de audio",
    hint: "La playlist de audio alternativa no está disponible o bloquea CORS.",
  },
  subtitleTrackLoadError: {
    title: "No se pudo cargar la pista de subtítulos",
    hint: "La playlist de subtítulos no está disponible o bloquea CORS.",
  },
  subtitleFragLoadError: {
    title: "No se pudo cargar un fragmento de subtítulos",
    hint: "Prueba a desactivar los subtítulos o elige otra pista.",
  },
  subtitleFragParsingError: {
    title: "No se pudieron interpretar los subtítulos",
    hint: "El formato de la pista puede no estar soportado por HLS.js.",
  },
  keySystemError: {
    title: "Este contenido requiere DRM",
    hint: "El laboratorio no configura servidores de licencias EME. Usa contenido sin DRM.",
  },
  muxError: {
    title: "No se pudieron empaquetar los datos del stream",
    hint: "El formato de los segmentos puede no ser compatible con el navegador.",
  },
};

function typeTitle(type: string | undefined): string {
  switch (type) {
    case ERROR_TYPES.NETWORK:
      return "Error de red";
    case ERROR_TYPES.MEDIA:
      return "Error de reproducción";
    case ERROR_TYPES.KEY_SYSTEM:
      return "Error de DRM";
    case ERROR_TYPES.MUX:
      return "Error de formato";
    default:
      return "Error de HLS.js";
  }
}

function typeHint(type: string | undefined): string {
  switch (type) {
    case ERROR_TYPES.NETWORK:
      return "Comprueba la URL, la conexión y que el servidor permita CORS desde este dominio.";
    case ERROR_TYPES.MEDIA:
      return "El navegador no ha podido decodificar el contenido. Prueba otra fuente o revisa los códecs.";
    case ERROR_TYPES.KEY_SYSTEM:
      return "Este contenido usa DRM y la demo no configura licencias EME.";
    case ERROR_TYPES.MUX:
      return "El contenido no ha podido procesarse. Prueba otra fuente.";
    default:
      return "Prueba a reintentar la carga o a seleccionar otra fuente.";
  }
}

export function describeHlsError(error: HlsErrorLike): PlayerErrorInfo {
  const mapped = error.details ? DETAIL_LABELS[error.details] : undefined;
  const type = error.type ?? ERROR_TYPES.OTHER;
  const code = error.response?.code;

  let title = mapped?.title ?? typeTitle(type);
  let hint = mapped?.hint ?? typeHint(type);

  if (code && type === ERROR_TYPES.NETWORK) {
    title = `${title} (HTTP ${code})`;
    if (code === 403)
      hint =
        "El servidor rechazó la petición (403). Puede requerir una URL firmada, token o cabeceras adicionales.";
    if (code === 404)
      hint = "El recurso no existe (404). Revisa la URL del manifiesto o de sus segmentos.";
  }

  const detailParts: string[] = [];
  if (error.details) detailParts.push(error.details);
  if (error.reason) detailParts.push(error.reason);
  if (code) detailParts.push(`HTTP ${code}`);
  const detail = detailParts.length > 0 ? detailParts.join(" · ") : "Sin detalle adicional";

  return {
    title,
    detail,
    hint,
    type,
    fatal: Boolean(error.fatal),
  };
}

export function decideRecovery(
  error: HlsErrorLike,
  lastMediaRecoveryAt: number | null,
  now: number,
): ErrorRecoveryAction {
  if (!error.fatal) return "ignore";

  if (error.type === ERROR_TYPES.MEDIA) {
    if (lastMediaRecoveryAt !== null && now - lastMediaRecoveryAt < MEDIA_RECOVERY_WINDOW_MS) {
      return "show-error";
    }
    return "recover-media";
  }

  return "show-error";
}

export function describeUnsupported(): PlayerErrorInfo {
  return {
    title: "Este navegador no puede reproducir HLS",
    detail: "No hay Media Source Extensions (MSE/ManagedMediaSource) ni soporte nativo de HLS.",
    hint: "Actualiza el navegador o prueba con una versión reciente de Chrome, Edge, Firefox o Safari.",
    type: "unsupported",
    fatal: true,
  };
}

export function describeNativeError(code: number | undefined): PlayerErrorInfo {
  switch (code) {
    case 1:
      return {
        title: "Carga interrumpida",
        detail: "MediaError 1 (MEDIA_ERR_ABORTED)",
        hint: "La carga se canceló antes de terminar. Pulsa Reintentar.",
        type: "native",
        fatal: true,
      };
    case 2:
      return {
        title: "Error de red al cargar el vídeo",
        detail: "MediaError 2 (MEDIA_ERR_NETWORK)",
        hint: "Comprueba la URL y la conexión de red.",
        type: "native",
        fatal: true,
      };
    case 3:
      return {
        title: "El navegador no pudo decodificar el vídeo",
        detail: "MediaError 3 (MEDIA_ERR_DECODE)",
        hint: "El stream o sus códecs no son compatibles con la reproducción nativa.",
        type: "native",
        fatal: true,
      };
    case 4:
      return {
        title: "Formato de vídeo no compatible",
        detail: "MediaError 4 (MEDIA_ERR_SRC_NOT_SUPPORTED)",
        hint: "La URL no es un HLS válido o el navegador no soporta su formato.",
        type: "native",
        fatal: true,
      };
    default:
      return {
        title: "No se pudo reproducir el vídeo",
        detail: "Error nativo del elemento <video>",
        hint: "Prueba otra fuente o vuelve a intentarlo.",
        type: "native",
        fatal: true,
      };
  }
}

export function describeLoadFailure(error: unknown): PlayerErrorInfo {
  const message = error instanceof Error ? error.message : "Error desconocido";
  return {
    title: "No se pudo iniciar el reproductor",
    detail: message,
    hint: "Recarga la página y vuelve a intentarlo. Si persiste, el motor HLS.js no pudo cargarse.",
    type: "engine",
    fatal: true,
  };
}
