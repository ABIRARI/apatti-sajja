import { readContent } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const c = await readContent();
  const top = new Set(c.categories.filter((x) => x.enabled && !x.parent_id).map((x) => x.id));
  const categories = c.categories
    .filter((x) => x.enabled && (!x.parent_id || top.has(x.parent_id)))
    .sort((a, b) => a.sort_order - b.sort_order);
  const ids = new Set(categories.map((x) => x.id));
  const videos = c.videos.filter((v) => v.published && ids.has(v.category_id)).sort((a, b) => a.sort_order - b.sort_order);
  return Response.json({ categories, videos, settings: c.settings }, { headers: { "cache-control": "no-store" } });
}
