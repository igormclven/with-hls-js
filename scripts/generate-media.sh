#!/usr/bin/env bash
# Genera los medios locales de HLS Player Lab.
# Requisitos: ffmpeg (con libx264, aac y drawtext), espeak-ng, python3 y las fuentes DejaVu.
# El resultado se versiona en public/hls; este script no se ejecuta durante el build.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PUBLIC="$ROOT/public/hls"
TMP="$(mktemp -d /tmp/hls-lab-media.XXXXXX)"
trap 'rm -rf "$TMP"' EXIT

FF="ffmpeg -hide_banner -loglevel error -y"
FONT_SANS="/usr/share/fonts/TTF/DejaVuSans-Bold.ttf"
FONT_MONO="/usr/share/fonts/TTF/DejaVuSansMono.ttf"
FONT_MONO_BOLD="/usr/share/fonts/TTF/DejaVuSansMono-Bold.ttf"

for f in "$FONT_SANS" "$FONT_MONO" "$FONT_MONO_BOLD"; do
  [[ -f "$f" ]] || { echo "Falta la fuente $f" >&2; exit 1; }
done

rm -rf "$PUBLIC/demo" "$PUBLIC/live"
mkdir -p "$PUBLIC/demo/video/720p" "$PUBLIC/demo/video/480p" "$PUBLIC/demo/video/360p" \
  "$PUBLIC/demo/audio/es" "$PUBLIC/demo/audio/en" "$PUBLIC/demo/subs/es" "$PUBLIC/demo/subs/en" \
  "$PUBLIC/live/medium" "$PUBLIC/live/low"

# 1. Vídeo maestro de 32 s: señal de prueba original, 1280x720 a 30 fps.
cat > "$TMP/filter.txt" <<EOF
gradients=s=1280x720:r=30:d=32:c0=0x071011:c1=0x12292A:c2=0x1D4040:c3=0x071011:n=4:x0=640:y0=360:x1=1280:y1=720:speed=0.003:type=radial,
drawtext=fontfile=$FONT_SANS:text='HLS':fontsize=440:fontcolor=0xFFFFFF@0.035:x=660:y=120,
drawbox=x=44:y=44:w=1192:h=632:color=0x9FB3AD@0.20:t=2,
drawbox=x=44:y=122:w=1192:h=1:color=0x9FB3AD@0.30:t=fill,
drawbox=x=44:y=626:w=1192:h=1:color=0x9FB3AD@0.30:t=fill,
drawtext=fontfile=$FONT_SANS:text='HLS PLAYER LAB':fontcolor=0xF2F4EE:fontsize=32:x=86:y=68,
drawtext=fontfile=$FONT_MONO:text='SALA DE CONTROL  /  CANAL 01':fontcolor=0xFF6B35:fontsize=17:x=88:y=103,
drawtext=fontfile=$FONT_MONO:text='SEÑAL DE PRUEBA  ·  VOD':fontcolor=0xFFC14D:fontsize=18:x=950:y=82,
drawtext=fontfile=$FONT_MONO_BOLD:timecode='00\:00\:00\:00':r=30:fontcolor=0xF2F4EE:fontsize=92:x=82:y=176,
drawbox=x=86:y=310:w=640:h=1:color=0xFF6B35@0.65:t=fill,
drawtext=fontfile=$FONT_MONO:text='1280 × 720  ·  30 FPS  ·  fMP4  ·  SEGMENTOS DE 4 s':fontcolor=0x9EADA8:fontsize=20:x=86:y=330,
drawtext=fontfile=$FONT_SANS:text='STREAMING ADAPTATIVO':fontcolor=0xF2F4EE:fontsize=38:x=85:y=404,
drawtext=fontfile=$FONT_MONO:text='HLS.js 1.7.5  /  MSE  /  ABR  /  PISTAS MÚLTIPLES':fontcolor=0xFF6B35:fontsize=19:x=87:y=464,
drawtext=fontfile=$FONT_MONO:text='CALIDADES DISPONIBLES':fontcolor=0x9EADA8:fontsize=16:x=858:y=148,
drawtext=fontfile=$FONT_MONO:text='720p  ·  0.8 Mbps':fontcolor=0xF2F4EE:fontsize=17:x=860:y=178,
drawbox=x=860:y=204:w=300:h=14:color=0x243031:t=fill,
drawbox=x=860:y=204:w=234:h=14:color=0xFF6B35:t=fill,
drawtext=fontfile=$FONT_MONO:text='480p  ·  0.45 Mbps':fontcolor=0xF2F4EE:fontsize=17:x=860:y=234,
drawbox=x=860:y=260:w=300:h=14:color=0x243031:t=fill,
drawbox=x=860:y=260:w=168:h=14:color=0xFFC14D:t=fill,
drawtext=fontfile=$FONT_MONO:text='360p  ·  0.25 Mbps':fontcolor=0xF2F4EE:fontsize=17:x=860:y=290,
drawbox=x=860:y=316:w=300:h=14:color=0x243031:t=fill,
drawbox=x=860:y=316:w=104:h=14:color=0x7CE5B8:t=fill,
drawtext=fontfile=$FONT_MONO:text='BARRAS DE REFERENCIA':fontcolor=0x9EADA8:fontsize=15:x=860:y=430,
drawbox=x=860:y=470:w=36:h=112:color=0xD9D9D9:t=fill,
drawbox=x=904:y=470:w=36:h=112:color=0xE7D84B:t=fill,
drawbox=x=948:y=470:w=36:h=112:color=0x4BD6E7:t=fill,
drawbox=x=992:y=470:w=36:h=112:color=0x54D18C:t=fill,
drawbox=x=1036:y=470:w=36:h=112:color=0xD66BE0:t=fill,
drawbox=x=1080:y=470:w=36:h=112:color=0xE75A5A:t=fill,
drawbox=x=1124:y=470:w=36:h=112:color=0x5B7BE8:t=fill,
drawtext=fontfile=$FONT_MONO:text='GENERADO LOCALMENTE  ·  SIN FOTOGRAFÍAS NI MATERIAL DE TERCEROS':fontcolor=0x7F938F:fontsize=14:x=86:y=548,
drawtext=fontfile=$FONT_MONO:text='00          04          08          12          16          20          24          28          32':fontcolor=0x9EADA8:fontsize=16:x=88:y=642,
drawbox=x=86:y=638:w=48:h=4:color=0xFF6B35:t=fill[v]
EOF
$FF -filter_complex "$(cat "$TMP/filter.txt")" -map '[v]' -t 32 -r 30 \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -g 120 -keyint_min 120 -sc_threshold 0 \
  -movflags +faststart "$TMP/master.mp4"

# 2. Narraciones sintéticas y lecho armónico (dos pistas diferenciadas).
cat > "$TMP/es.txt" <<'EOF'
Bienvenido a HLS Player Lab. Esta es una señal de prueba creada para demostrar streaming adaptativo. El vídeo viaja en pequeños fragmentos y el reproductor elige la calidad según la red. Activa los subtítulos, cambia la pista de audio o fuerza una resolución. Observa la telemetría: el búfer, la banda estimada y los fotogramas descartados te cuentan lo que está pasando. Cuando termines, abre el laboratorio y prueba con tus propios manifiestos HLS. Gracias por sintonizar.
EOF
cat > "$TMP/en.txt" <<'EOF'
Welcome to HLS Player Lab. This is a test signal built to demonstrate adaptive streaming. Video travels in small fragments, and the player picks a quality level based on your network. Turn on captions, switch the audio track, or force a resolution. Watch the telemetry: buffer, estimated bandwidth, and dropped frames tell you what is happening. When you are done, open the lab and try your own HLS manifests. Thanks for tuning in.
EOF
espeak-ng -v es -s 162 -p 42 -a 150 -f "$TMP/es.txt" -w "$TMP/es-raw.wav"
espeak-ng -v en-us -s 162 -p 42 -a 150 -f "$TMP/en.txt" -w "$TMP/en-raw.wav"

for lang in es en; do
  base=110
  third=164.81
  if [[ "$lang" == "en" ]]; then base=98; third=146.83; fi
  $FF -i "$TMP/$lang-raw.wav" \
    -f lavfi -i "sine=frequency=$base:duration=32:sample_rate=48000" \
    -f lavfi -i "sine=frequency=$third:duration=32:sample_rate=48000" \
    -filter_complex "[0:a]aresample=48000,highpass=f=90,acompressor=threshold=-18dB:ratio=3:attack=10:release=180,volume=1.5,apad=whole_dur=32,atrim=0:32[voice];[1:a]volume=0.035[s1];[2:a]volume=0.018[s2];[voice][s1][s2]amix=inputs=3:duration=longest:normalize=0,alimiter=limit=0.9[a]" \
    -map '[a]' -t 32 -ac 1 -ar 48000 -c:a pcm_s16le "$TMP/audio-$lang.wav"
done

# 3. Calidades VOD (solo vídeo; el audio viaja en pistas separadas).
encode_video() {
  local name="$1" width="$2" height="$3" bitrate="$4" level="$5"
  $FF -i "$TMP/master.mp4" -an -t 32 \
    -vf "scale=${width}:${height}:flags=lanczos" \
    -c:v libx264 -preset slow -profile:v main -level:v "$level" \
    -b:v "$bitrate" -maxrate "$((bitrate * 125 / 100))" -bufsize "$((bitrate * 2))" \
    -g 120 -keyint_min 120 -sc_threshold 0 -pix_fmt yuv420p -r 30 \
    -movflags +faststart "$TMP/video-$name.mp4"
  $FF -i "$TMP/video-$name.mp4" -an -c:v copy \
    -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_type fmp4 \
    -hls_fmp4_init_filename init.mp4 -hls_flags independent_segments \
    -hls_segment_filename "$PUBLIC/demo/video/$name/seg_%03d.m4s" \
    "$PUBLIC/demo/video/$name/index.m3u8"
}
encode_video 720p 1280 720 800000 3.1
encode_video 480p 854 480 450000 3.0
encode_video 360p 640 360 250000 3.0

# 4. Pistas de audio VOD en fMP4.
for lang in es en; do
  $FF -i "$TMP/audio-$lang.wav" -vn -c:a aac -b:a 64k -ac 1 -ar 48000 -t 32 "$TMP/audio-$lang.m4a"
  $FF -i "$TMP/audio-$lang.m4a" -vn -c:a copy \
    -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_type fmp4 \
    -hls_fmp4_init_filename init.mp4 -hls_flags independent_segments \
    -hls_segment_filename "$PUBLIC/demo/audio/$lang/seg_%03d.m4s" \
    "$PUBLIC/demo/audio/$lang/index.m3u8"
done

# 5. Subtítulos WebVTT segmentados (español e inglés) y manifiesto maestro.
python3 - "$PUBLIC" <<'PY'
import pathlib, sys

public = pathlib.Path(sys.argv[1])
cues = {
    "es": [
        "Bienvenido a HLS Player Lab.",
        "Una señal de prueba para aprender streaming.",
        "El vídeo viaja en fragmentos de cuatro segundos.",
        "El reproductor elige la calidad según la red.",
        "Calidad automática o selección manual.",
        "El búfer se adapta a la velocidad de descarga.",
        "Cambia la pista de audio cuando quieras.",
        "Los subtítulos están integrados en el manifiesto.",
        "Observa la latencia y la banda estimada.",
        "Los fotogramas descartados también cuentan.",
        "Prueba el modo en directo con ventana DVR.",
        "Puedes retroceder y volver al borde en vivo.",
        "Abre el laboratorio y carga tu propia URL.",
        "Recuerda que el servidor debe permitir CORS.",
        "La telemetría muestra lo que ocurre de verdad.",
        "Gracias por sintonizar HLS Player Lab.",
    ],
    "en": [
        "Welcome to HLS Player Lab.",
        "A test signal built to learn streaming.",
        "Video travels in four-second fragments.",
        "The player picks quality based on your network.",
        "Automatic quality or manual selection.",
        "The buffer adapts to download speed.",
        "Switch the audio track at any time.",
        "Captions are embedded in the manifest.",
        "Watch latency and estimated bandwidth.",
        "Dropped frames count as well.",
        "Try live mode with its DVR window.",
        "Rewind, then jump back to the live edge.",
        "Open the lab and load your own URL.",
        "Remember that the server must allow CORS.",
        "Telemetry shows what is really happening.",
        "Thanks for tuning in to HLS Player Lab.",
    ],
}

def stamp(seconds: float, sep: str) -> str:
    ms = round(seconds * 1000)
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}{sep}{ms:03d}"

for lang, lines in cues.items():
    folder = public / "demo" / "subs" / lang
    folder.mkdir(parents=True, exist_ok=True)
    for seg in range(8):
        start = seg * 4
        body = ["WEBVTT", f"X-TIMESTAMP-MAP=MPEGTS:{start * 90000},LOCAL:00:00:00.000", ""]
        for j in range(2):
            a = 0.5 + j * 1.6
            b = 1.9 + j * 1.6
            body += [f"{stamp(a, '.')} --> {stamp(b, '.')}", lines[seg * 2 + j], ""]
        (folder / f"seg_{seg:03d}.vtt").write_text("\n".join(body), encoding="utf-8")
    playlist = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-TARGETDURATION:4", "#EXT-X-MEDIA-SEQUENCE:0", "#EXT-X-PLAYLIST-TYPE:VOD"]
    for seg in range(8):
        playlist += ["#EXTINF:4.000,", f"seg_{seg:03d}.vtt"]
    playlist.append("#EXT-X-ENDLIST")
    (folder / "index.m3u8").write_text("\n".join(playlist) + "\n", encoding="utf-8")

master = [
    "#EXTM3U",
    "#EXT-X-VERSION:7",
    "#EXT-X-INDEPENDENT-SEGMENTS",
    '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio",NAME="Español",LANGUAGE="es",DEFAULT=YES,AUTOSELECT=YES,CHANNELS="1",URI="audio/es/index.m3u8"',
    '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio",NAME="English",LANGUAGE="en",DEFAULT=NO,AUTOSELECT=YES,CHANNELS="1",URI="audio/en/index.m3u8"',
    '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="Español",LANGUAGE="es",DEFAULT=YES,AUTOSELECT=YES,FORCED=NO,URI="subs/es/index.m3u8"',
    '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="English",LANGUAGE="en",DEFAULT=NO,AUTOSELECT=YES,FORCED=NO,URI="subs/en/index.m3u8"',
    '#EXT-X-STREAM-INF:BANDWIDTH=884000,AVERAGE-BANDWIDTH=864000,CODECS="avc1.4d401f,mp4a.40.2",RESOLUTION=1280x720,FRAME-RATE=30.000,AUDIO="audio",SUBTITLES="subs"',
    "video/720p/index.m3u8",
    '#EXT-X-STREAM-INF:BANDWIDTH=534000,AVERAGE-BANDWIDTH=514000,CODECS="avc1.4d401e,mp4a.40.2",RESOLUTION=854x480,FRAME-RATE=30.000,AUDIO="audio",SUBTITLES="subs"',
    "video/480p/index.m3u8",
    '#EXT-X-STREAM-INF:BANDWIDTH=334000,AVERAGE-BANDWIDTH=314000,CODECS="avc1.4d401e,mp4a.40.2",RESOLUTION=640x360,FRAME-RATE=30.000,AUDIO="audio",SUBTITLES="subs"',
    "video/360p/index.m3u8",
]
(public / "demo" / "master.m3u8").write_text("\n".join(master) + "\n", encoding="utf-8")
PY

# 6. Póster a partir del máster.
$FF -ss 6.4 -i "$TMP/master.mp4" -frames:v 1 -q:v 2 "$PUBLIC/demo/poster.jpg"

# 7. Segmentos para el directo sintético: dos calidades con audio incluido.
encode_live() {
  local name="$1" width="$2" height="$3" bitrate="$4" level="$5"
  $FF -i "$TMP/master.mp4" -i "$TMP/audio-es.m4a" -t 32 \
    -map 0:v -map 1:a \
    -vf "scale=${width}:${height}:flags=lanczos" \
    -c:v libx264 -preset slow -profile:v main -level:v "$level" \
    -b:v "$bitrate" -maxrate "$((bitrate * 125 / 100))" -bufsize "$((bitrate * 2))" \
    -g 120 -keyint_min 120 -sc_threshold 0 -pix_fmt yuv420p -r 30 \
    -c:a aac -b:a 64k -ac 1 -ar 48000 \
    -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_type fmp4 \
    -hls_fmp4_init_filename init.mp4 -hls_flags independent_segments \
    -hls_segment_filename "$PUBLIC/live/$name/seg_%03d.m4s" \
    "$PUBLIC/live/$name/index.m3u8"
  # La playlist la genera el Route Handler; el init.mp4 y los segmentos se quedan.
  rm -f "$PUBLIC/live/$name/index.m3u8"
}

encode_live medium 854 480 450000 3.0
encode_live low 640 360 250000 3.0

# Limpieza de playlists estáticas del directo: las genera el Route Handler.
# (Se generaron en $TMP, no en public.)

echo "Medios generados en public/hls:"
du -sh "$PUBLIC/demo" "$PUBLIC/live"
find "$PUBLIC/demo/video" "$PUBLIC/demo/audio" -name '*.m4s' | wc -l | xargs echo "Segmentos VOD:"
find "$PUBLIC/live" -name '*.m4s' | wc -l | xargs echo "Segmentos directo:"
