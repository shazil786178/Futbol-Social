import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { clubRoomPaths } from "@/lib/seo/schema";
import { SITE_URL } from "@/lib/seo/site";

const STATIC: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/matches", priority: 0.9 },
  { path: "/clips", priority: 0.8 },
  { path: "/chat", priority: 0.8 },
  { path: "/predictor", priority: 0.8 },
  { path: "/rooms", priority: 0.7 },
  { path: "/news", priority: 0.7 },
  { path: "/leaderboard", priority: 0.6 },
  { path: "/games", priority: 0.6 },
  { path: "/fantasy", priority: 0.6 },
  { path: "/train", priority: 0.5 },
  { path: "/shots", priority: 0.5 },
  { path: "/wall", priority: 0.5 },
  { path: "/pitch", priority: 0.4 },
  { path: "/call", priority: 0.4 },
  { path: "/topbins", priority: 0.4 },
  { path: "/pundit", priority: 0.4 },
  { path: "/skits", priority: 0.4 },
  { path: "/oracle", priority: 0.3 },
  { path: "/verdicts", priority: 0.3 },
  { path: "/privacy", priority: 0.2 },
  { path: "/terms", priority: 0.2 },
  { path: "/pro", priority: 0.2 },
];

async function publicIds(table: "matches" | "news_articles") {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [] as string[];
  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const since = new Date(Date.now() - 21 * 86_400_000).toISOString();
    let query = supabase.from(table).select("id").limit(500);
    if (table === "matches") query = query.gte("kickoff_at", since);
    const { data, error } = await query;
    if (error || !data) return [];
    return data.map((row) => String(row.id));
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = STATIC.map((item) => ({
    url: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    lastModified: now,
    changeFrequency: item.path === "/" || item.path === "/matches" ? "hourly" : "daily",
    priority: item.priority,
  }));

  for (const path of clubRoomPaths()) {
    entries.push({
      url: `${SITE_URL}${path}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.6,
    });
  }

  const [matchIds, newsIds] = await Promise.all([
    publicIds("matches"),
    publicIds("news_articles"),
  ]);

  for (const id of matchIds) {
    entries.push({
      url: `${SITE_URL}/matches/${id}`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.8,
    });
  }
  for (const id of newsIds) {
    entries.push({
      url: `${SITE_URL}/news/${id}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.5,
    });
  }

  return entries;
}
