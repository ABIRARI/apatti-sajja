import { isSupportedExternal } from "./media";
import { defaultSettings } from "./seed";
import type { Category, Settings, Video } from "./types";

const text = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const color = (v: unknown, fallback: string) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v) : fallback);

/** Only our own uploads and illustrations, or https links, may be stored as media addresses. */
function asset(v: unknown): string {
  const s = text(v, 1000);
  if (!s || /^\/(api\/media|illustrations)\/[\w.-]+$/.test(s) || s.startsWith("https://")) return s;
  throw new Error("Unsupported media address.");
}

export function cleanCategory(input: Category): Category {
  const row: Category = {
    id: text(input.id, 80),
    parent_id: input.parent_id ? text(input.parent_id, 80) : null,
    name_mr: text(input.name_mr, 120),
    name_en: text(input.name_en, 120),
    color: color(input.color, "#12335b"),
    image_url: asset(input.image_url),
    sort_order: Number(input.sort_order) || 0,
    enabled: Boolean(input.enabled),
  };
  if (!row.id || !row.name_mr) throw new Error("A Marathi name is required.");
  return row;
}

export function cleanVideo(input: Video): Video {
  const url = asset(input.video_url);
  if (url.startsWith("https://") && !url.includes("/storage/v1/object/public/") && !isSupportedExternal(url))
    throw new Error("Use a YouTube, Vimeo, or direct https .mp4 / .webm link.");
  const row: Video = {
    id: text(input.id, 80),
    category_id: text(input.category_id, 80),
    title_mr: text(input.title_mr),
    title_en: text(input.title_en),
    description: text(input.description, 2000),
    video_url: url,
    thumbnail_url: asset(input.thumbnail_url),
    subtitle_url: asset(input.subtitle_url),
    duration: Math.max(0, Math.round(Number(input.duration) || 0)),
    sort_order: Number(input.sort_order) || 0,
    published: Boolean(input.published),
  };
  if (!row.id || !row.title_mr || !row.category_id) throw new Error("A Marathi title and a category are required.");
  return row;
}

export function cleanSettings(input: Settings): Settings {
  const d = defaultSettings;
  return {
    app_name: text(input.app_name, 100) || d.app_name,
    tagline: text(input.tagline, 200),
    logo_primary: asset(input.logo_primary),
    logo_secondary: asset(input.logo_secondary),
    color_primary: color(input.color_primary, d.color_primary),
    color_accent: color(input.color_accent, d.color_accent),
    color_background: color(input.color_background, d.color_background),
    contacts: (Array.isArray(input.contacts) ? input.contacts : [])
      .map((c) => ({ label: text(c.label, 60), number: text(c.number, 20).replace(/[^\d+ -]/g, "") }))
      .filter((c) => c.number)
      .slice(0, 8),
    autoplay_next: Boolean(input.autoplay_next),
    home_circle_size: ["large", "medium", "compact"].includes(input.home_circle_size) ? input.home_circle_size : "large",
    home_show_tagline: Boolean(input.home_show_tagline),
    home_show_contacts: Boolean(input.home_show_contacts),
  };
}
