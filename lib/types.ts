export interface Category {
  id: string;
  parent_id: string | null;
  name_mr: string;
  name_en: string;
  color: string;
  image_url: string;
  sort_order: number;
  enabled: boolean;
}

export interface Video {
  id: string;
  category_id: string;
  title_mr: string;
  title_en: string;
  description: string;
  video_url: string;
  thumbnail_url: string;
  subtitle_url: string;
  duration: number;
  sort_order: number;
  published: boolean;
}

export interface Contact {
  label: string;
  number: string;
}

export interface Settings {
  app_name: string;
  tagline: string;
  logo_primary: string;
  logo_secondary: string;
  color_primary: string;
  color_accent: string;
  color_background: string;
  contacts: Contact[];
  autoplay_next: boolean;
  home_circle_size: "large" | "medium" | "compact";
  home_show_tagline: boolean;
  home_show_contacts: boolean;
}

export interface Content {
  categories: Category[];
  videos: Video[];
  settings: Settings;
}

export type Folder = "videos" | "thumbnails" | "subtitles" | "images";
