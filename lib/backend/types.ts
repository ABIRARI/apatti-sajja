import type { Category, Content, Folder, Settings, Video } from "../types";

export interface Backend {
  mode: "local" | "supabase";
  /** Public visitors receive only enabled categories and published videos. */
  getContent(admin?: boolean): Promise<Content>;
  currentAdmin(): Promise<string | null>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  saveCategory(category: Category): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  saveVideo(video: Video): Promise<void>;
  deleteVideo(id: string): Promise<void>;
  reorder(table: "categories" | "videos", ids: string[]): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  upload(file: Blob, name: string, folder: Folder, onProgress?: (fraction: number) => void): Promise<string>;
}
