import type { Metadata } from "next";

export const siteName = "設計道場";

export function pageMetadata(
  title: string,
  description: string,
  path: string,
  site = process.env.NEXT_PUBLIC_SITE_URL?.trim(),
): Metadata {
  const url = site ? new URL(path, site).href : undefined;
  const socialTitle = title === siteName ? title : title + " | " + siteName;
  const images = site
    ? [{ url: new URL("/icon.png", site).href, width: 512, height: 512, alt: siteName }]
    : undefined;
  return {
    title,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: { type: "website", title: socialTitle, description, url, siteName, locale: "ja_JP", images },
    twitter: { card: "summary", title: socialTitle, description, images },
  };
}
