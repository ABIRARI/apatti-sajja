import { readContent } from "@/lib/server/store";
import { defaultSettings } from "@/lib/seed";
import type { Settings } from "@/lib/types";

export const dynamic = "force-dynamic";

async function settings(): Promise<Settings> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url) return (await readContent()).settings;
  try {
    const res = await fetch(`${url}/rest/v1/settings?id=eq.1&select=data`, { headers: { apikey: key! }, cache: "no-store" });
    const rows = await res.json();
    return { ...defaultSettings, ...rows[0]?.data };
  } catch {
    return defaultSettings;
  }
}

export async function GET() {
  const s = await settings();
  return new Response(
    JSON.stringify({
      name: s.app_name,
      short_name: s.app_name,
      description: s.tagline,
      lang: "mr",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: s.color_background,
      theme_color: s.color_primary,
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    }),
    { headers: { "content-type": "application/manifest+json", "cache-control": "no-cache" } },
  );
}
