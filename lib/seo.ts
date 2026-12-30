import type { Metadata } from "next";

import { SITE_DESCRIPTION, SITE_NAME, getSiteUrl } from "@/lib/site";

const OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "HLS Player Lab: laboratorio de streaming adaptativo con Next.js y HLS.js",
};

interface PageMetadataOptions {
  title: string;
  description?: string;
  path: string;
  absoluteTitle?: boolean;
}

export function buildPageMetadata({
  title,
  description = SITE_DESCRIPTION,
  path,
  absoluteTitle = false,
}: PageMetadataOptions): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: "website",
      locale: "es_ES",
      url: path,
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

export function siteUrl(): string {
  return getSiteUrl();
}
