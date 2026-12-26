import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mediaUrls } from "../media";
import { defaultSettings } from "../seed";
import type { Category, Content, Folder, Settings, Video } from "../types";
import { cleanCategory, cleanSettings, cleanVideo } from "../validate";
import type { Backend } from "./types";
import { xhrUpload } from "./xhr";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

let client: SupabaseClient | null = null;
const db = () => (client ??= createClient(URL_, KEY));

function check<T extends { error: { message: string } | null }>(result: T): T {
  if (result.error) throw new Error(result.error.message);
  return result;
}

/** A write blocked by row-level security affects zero rows without an error, so require a row back. */
function mustAffect(result: { error: { message: string } | null; data: unknown[] | null }) {
  check(result);
  if (!result.data?.length) throw new Error("Nothing was changed. Check that you are signed in as an administrator.");
}

/** Runs a change, then removes Storage files that no record points to any more. */
async function withCleanup(change: () => Promise<void>) {
  const before = mediaUrls(await supabaseBackend.getContent(true));
  await change();
  const used = new Set(mediaUrls(await supabaseBackend.getContent(true)));
  const marker = "/storage/v1/object/public/media/";
  const gone = before.filter((u) => !used.has(u) && u.startsWith(URL_) && u.includes(marker)).map((u) => u.split(marker)[1]);
  if (gone.length) await db().storage.from("media").remove(gone);
}

export const supabaseBackend: Backend = {
  mode: "supabase",

  async getContent(admin) {
    let categories = db().from("categories").select("*").order("sort_order");
    let videos = db().from("videos").select("*").order("sort_order");
    // RLS already hides these from visitors; the filter keeps a signed-in admin's public view identical.
    if (!admin) {
      categories = categories.eq("enabled", true);
      videos = videos.eq("published", true);
    }
    const [c, v, s] = await Promise.all([categories, videos, db().from("settings").select("data").eq("id", 1).maybeSingle()]);
    check(c);
    check(v);
    check(s);
    let cats = (c.data ?? []) as Category[];
    let vids = (v.data ?? []) as Video[];
    if (!admin) {
      const top = new Set(cats.filter((x) => !x.parent_id).map((x) => x.id));
      cats = cats.filter((x) => !x.parent_id || top.has(x.parent_id));
      const ids = new Set(cats.map((x) => x.id));
      vids = vids.filter((x) => ids.has(x.category_id));
    }
    return { categories: cats, videos: vids, settings: { ...defaultSettings, ...(s.data?.data as Partial<Settings>) } } as Content;
  },

  async currentAdmin() {
    const { data } = await db().auth.getSession();
    if (!data.session) return null;
    const { data: ok } = await db().rpc("is_admin");
    return ok ? (data.session.user.email ?? "admin") : null;
  },

  async signIn(email, password) {
    check(await db().auth.signInWithPassword({ email, password }));
    const { data: ok } = await db().rpc("is_admin");
    if (!ok) {
      await db().auth.signOut();
      throw new Error("This account is not an administrator.");
    }
  },

  async signOut() {
    await db().auth.signOut();
  },

  async saveCategory(input) {
    const row = cleanCategory(input);
    await withCleanup(async () => mustAffect(await db().from("categories").upsert(row).select("id")));
  },
  async deleteCategory(id) {
    await withCleanup(async () => mustAffect(await db().from("categories").delete().eq("id", id).select("id")));
  },
  async saveVideo(input) {
    const row = cleanVideo(input);
    await withCleanup(async () => mustAffect(await db().from("videos").upsert(row).select("id")));
  },
  async deleteVideo(id) {
    await withCleanup(async () => mustAffect(await db().from("videos").delete().eq("id", id).select("id")));
  },
  async reorder(table, ids) {
    await Promise.all(ids.map(async (id, i) => mustAffect(await db().from(table).update({ sort_order: i }).eq("id", id).select("id"))));
  },
  async saveSettings(input) {
    const data = cleanSettings(input);
    await withCleanup(async () => mustAffect(await db().from("settings").upsert({ id: 1, data }).select("id")));
  },

  /** Uploads go straight from the browser to Storage, so Vercel's request size limit does not apply. */
  async upload(file, name, folder: Folder, onProgress) {
    const ext = name.split(".").pop()?.toLowerCase() ?? "bin";
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { data } = await db().auth.getSession();
    if (!data.session) throw new Error("Your session has expired. Sign in again.");
    const types: Record<string, string> = { mp4: "video/mp4", webm: "video/webm", vtt: "text/vtt", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
    await xhrUpload(
      `${URL_}/storage/v1/object/media/${path}`,
      file,
      { apikey: KEY, authorization: `Bearer ${data.session.access_token}`, "content-type": types[ext] ?? "application/octet-stream", "cache-control": "max-age=31536000" },
      onProgress,
    );
    return db().storage.from("media").getPublicUrl(path).data.publicUrl;
  },
};
