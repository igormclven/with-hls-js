import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HLS Player Lab",
    short_name: "HLS Lab",
    description: "Laboratorio de streaming adaptativo con Next.js y HLS.js.",
    start_url: "/",
    display: "standalone",
    background_color: "#071011",
    theme_color: "#071011",
    lang: "es",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
