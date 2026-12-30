import { buildLiveMasterPlaylist, buildLiveMediaPlaylist } from "@/lib/live/playlist";

export const dynamic = "force-dynamic";

const PLAYLIST_HEADERS = {
  "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

function notFound(): Response {
  return new Response("Playlist no encontrada\n", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ file: string }> },
): Promise<Response> {
  const { file } = await context.params;

  if (file === "master.m3u8") {
    return new Response(buildLiveMasterPlaylist(), { headers: PLAYLIST_HEADERS });
  }

  if (file.endsWith(".m3u8")) {
    const renditionId = file.slice(0, -".m3u8".length);
    const playlist = buildLiveMediaPlaylist(renditionId, Date.now());
    if (playlist) return new Response(playlist, { headers: PLAYLIST_HEADERS });
  }

  return notFound();
}
