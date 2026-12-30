# Fuentes locales

La aplicación incluye tres familias variables en formato WOFF2 (subconjunto latino) para no depender de CDN ni de peticiones externas en tiempo de ejecución. Se cargan con `next/font/local` desde `app/layout.tsx`.

| Archivo                       | Familia         | Uso                            | Licencia                  |
| ----------------------------- | --------------- | ------------------------------ | ------------------------- |
| `space-grotesk-latin.woff2`   | Space Grotesk   | Titulares y cifras destacadas  | SIL Open Font License 1.1 |
| `instrument-sans-latin.woff2` | Instrument Sans | Interfaz y textos de lectura   | SIL Open Font License 1.1 |
| `jetbrains-mono-latin.woff2`  | JetBrains Mono  | Telemetría, etiquetas y código | SIL Open Font License 1.1 |

Los textos completos de cada licencia están en `licenses/`. Las fuentes se obtuvieron desde Google Fonts y se distribuyen bajo los términos de la SIL Open Font License 1.1.
