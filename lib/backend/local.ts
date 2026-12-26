import type { Content } from "../types";
import type { Backend } from "./types";
import { xhrUpload } from "./xhr";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", credentials: "same-origin", ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

const post = <T>(url: string, body: unknown) =>
  request<T>(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

const action = async (name: string, payload: unknown) => {
  await post("/api/admin", { action: name, payload });
};

export const localBackend: Backend = {
  mode: "local",
  getContent: (admin) => request<Content>(admin ? "/api/admin" : "/api/content"),
  currentAdmin: async () => (await request<{ email: string | null }>("/api/auth")).email,
  signIn: async (email, password) => {
    await post("/api/auth", { email, password });
  },
  signOut: async () => {
    await request("/api/auth", { method: "DELETE" });
  },
  saveCategory: (c) => action("saveCategory", c),
  deleteCategory: (id) => action("deleteCategory", id),
  saveVideo: (v) => action("saveVideo", v),
  deleteVideo: (id) => action("deleteVideo", id),
  reorder: (table, ids) => action("reorder", { table, ids }),
  saveSettings: (s) => action("saveSettings", s),
  upload: async (file, name, folder, onProgress) => {
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    const text = await xhrUpload(
      `/api/admin/upload?folder=${folder}&ext=${encodeURIComponent(ext)}`,
      file,
      { "content-type": "application/octet-stream" },
      onProgress,
    );
    return JSON.parse(text).url as string;
  },
};
