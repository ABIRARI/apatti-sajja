import seed from "./seed.json";
import type { Content, Settings } from "./types";

export const defaultSettings = seed.settings as Settings;

export function seedContent(): Content {
  return {
    settings: structuredClone(defaultSettings),
    categories: seed.categories.map(([id, name_mr, name_en, color], i) => ({
      id,
      parent_id: null,
      name_mr,
      name_en,
      color,
      image_url: `/illustrations/${id}.svg`,
      sort_order: i,
      enabled: true,
    })),
    videos: seed.fireVideos.map(([title_mr, title_en], i) => ({
      id: `fire-${i + 1}`,
      category_id: "fire",
      title_mr,
      title_en,
      description: "",
      video_url: "",
      thumbnail_url: "",
      subtitle_url: "",
      duration: 0,
      sort_order: i,
      published: true,
    })),
  };
}
