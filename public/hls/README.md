# Medios locales de HLS Player Lab

Todo el contenido de esta carpeta es material original generado para el laboratorio. No hay fotografías, vídeos ni música de terceros. El script [`scripts/generate-media.sh`](../../scripts/generate-media.sh) reproduce estos archivos con `ffmpeg`, `espeak-ng`, `python3` y las fuentes DejaVu del sistema; el build de la aplicación no ejecuta ese script.

## `demo/` — VOD de 32 segundos

- **Vídeo:** 1280×720 a 30 fps en tres calidades H.264 Main en fMP4: 720p, 480p y 360p.
- **Segmentos:** 8 por calidad, de 4 s, con `init.mp4` y keyframes alineados.
- **Audio:** dos pistas AAC mono en fMP4, Español (`es`) e English (`en`), con narración sintética de `espeak-ng` y un lecho armónico generado con `ffmpeg`.
- **Subtítulos:** WebVTT segmentado en 8 archivos por idioma con `X-TIMESTAMP-MAP`, en español e inglés.
- **Manifiesto:** `demo/master.m3u8` con grupos `audio` y `subs`.
- **Póster:** `demo/poster.jpg`, fotograma del vídeo.
- **Contenido:** señal de prueba con reloj, barras de referencia y la marca HLS Player Lab; las pistas de audio y los subtítulos explican el funcionamiento del laboratorio.

Los archivos de audio pueden contener un noveno segmento residual de pocos milisegundos; HLS.js lo tolera y el vídeo dura 32 s.

## `live/` — segmentos para el directo sintético

- `live/medium/`: 854×480 con audio, `init.mp4` + `seg_000.m4s` … `seg_007.m4s`.
- `live/low/`: 640×360 con audio, `init.mp4` + `seg_000.m4s` … `seg_007.m4s`.

No hay playlists estáticas en estas carpetas: las genera `app/api/live/[file]/route.ts` a partir del reloj, con una ventana de 8 segmentos y discontinuidades al cerrar cada ciclo de 8. El generador puro está en `lib/live/playlist.ts`.

## Presupuesto y dependencias

- Tamaño total de `public/hls`: ~6 MB (límite de las pruebas: 12 MB).
- Generación: `npm run media:generate`.
- Las fuentes y herramientas usadas para generar (no para servir) no se distribuyen en esta carpeta. `espeak-ng` es software libre bajo GPLv3; solo se usa como herramienta de generación.
- Los streams públicos de Mux y Apple no se copian aquí: son URLs externas opcionales del catálogo.

## Reproducir la generación

```bash
npm run media:generate
```

El script elimina y vuelve a crear `demo/` y `live/`. No modifica `poster.jpg` fuera de `demo/`.
