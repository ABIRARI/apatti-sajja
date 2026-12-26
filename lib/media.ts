import type { Content } from "./types";

export type Source =
  | { kind: "none" }
  | { kind: "file"; src: string }
  | { kind: "youtube"; src: string; id: string }
  | { kind: "vimeo"; src: string; id: string };

export function parseSource(url: string): Source {
  if (!url) return { kind: "none" };
  const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: "youtube", src: url, id: yt[1] };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { kind: "vimeo", src: url, id: vm[1] };
  return { kind: "file", src: url };
}

/** External links accepted in the admin panel: YouTube, Vimeo, or a direct https MP4/WebM file. */
export function isSupportedExternal(url: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  const kind = parseSource(url).kind;
  if (kind === "youtube") return /(^|\.)(youtube\.com|youtu\.be)$/.test(u.hostname);
  if (kind === "vimeo") return /(^|\.)vimeo\.com$/.test(u.hostname);
  return /\.(mp4|webm)$/i.test(u.pathname);
}

const mr = new Intl.NumberFormat("mr-IN", { useGrouping: false });
export const toMr = (n: number) => mr.format(n);

export function clock(seconds: number, marathi = true): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const parts = h ? [h, m, s % 60] : [m, s % 60];
  const out = parts.map((p, i) => (i ? String(p).padStart(2, "0") : String(p))).join(":");
  return marathi ? out.replace(/\d/g, (d) => toMr(Number(d))) : out;
}

/** Accepts WebVTT or SRT text and returns WebVTT. */
export function toVtt(text: string): string {
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (clean.startsWith("WEBVTT")) return clean;
  return "WEBVTT\n\n" + clean.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
}

export function mediaUrls(c: Content): string[] {
  return [
    ...c.videos.flatMap((v) => [v.video_url, v.thumbnail_url, v.subtitle_url]),
    ...c.categories.map((x) => x.image_url),
    c.settings.logo_primary,
    c.settings.logo_secondary,
  ].filter(Boolean);
}
