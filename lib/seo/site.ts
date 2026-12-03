import type { Metadata } from "next";

/** Canonical origin. Override with NEXT_PUBLIC_SITE_URL in each environment. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://futbol-social.vercel.app"
).replace(/\/$/, "");

export const SITE_NAME = "Futbol Social";

export const DEFAULT_TITLE = "Futbol Social — live football chat and predictions";

export const DEFAULT_DESCRIPTION =
  "Live football chat, score predictions, and fan clips while the match is on. Premier League, La Liga, Bundesliga, Champions League, and MLS.";

/** Fill these when the store listings exist. Empty means the schema omits the link. */
export const STORE_LINKS = {
  appStore: process.env.NEXT_PUBLIC_APP_STORE_URL?.trim() || "",
  playStore: process.env.NEXT_PUBLIC_PLAY_STORE_URL?.trim() || "",
};

export const APP_ID_PLACEHOLDER = "com.futbolsocial.app";

export function absoluteUrl(path: string) {
  if (!path || path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

type PageMetaInput = {
  title: string;
  description: string;
  path: string;
  index?: boolean;
};

/** Titles stay as written. The root layout does not append the brand again. */
export function pageMeta({
  title,
  description,
  path,
  index = true,
}: PageMetaInput): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: index
      ? { index: true, follow: true }
      : { index: false, follow: false, nocache: true },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export function privateMeta(title: string, path: string): Metadata {
  return pageMeta({
    title,
    description: DEFAULT_DESCRIPTION,
    path,
    index: false,
  });
}
