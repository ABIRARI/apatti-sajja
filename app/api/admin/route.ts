import { isAdmin, sameOrigin } from "@/lib/server/auth";
import { mediaUrls } from "@/lib/media";
import { readContent, removeOrphans, updateContent } from "@/lib/server/store";
import type { Content } from "@/lib/types";
import { cleanCategory, cleanSettings, cleanVideo } from "@/lib/validate";

export const dynamic = "force-dynamic";

const denied = () => Response.json({ error: "Please sign in as administrator." }, { status: 401 });
const bySort = <T extends { sort_order: number }>(rows: T[]) => [...rows].sort((a, b) => a.sort_order - b.sort_order);

export async function GET() {
  if (!(await isAdmin())) return denied();
  const c = await readContent();
  return Response.json({ ...c, categories: bySort(c.categories), videos: bySort(c.videos) });
}

function upsert<T extends { id: string }>(rows: T[], row: T) {
  const i = rows.findIndex((r) => r.id === row.id);
  if (i < 0) rows.push(row);
  else rows[i] = row;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function apply(c: Content, action: string, p: any) {
  if (action === "saveCategory") {
    const row = cleanCategory(p);
    if (row.parent_id) {
      const parent = c.categories.find((x) => x.id === row.parent_id);
      if (!parent || parent.parent_id || parent.id === row.id || c.categories.some((x) => x.parent_id === row.id))
        throw new Error("A subcategory can only sit directly under a main category.");
    }
    upsert(c.categories, row);
  } else if (action === "deleteCategory") {
    const gone = new Set(c.categories.filter((x) => x.id === p || x.parent_id === p).map((x) => x.id));
    c.categories = c.categories.filter((x) => !gone.has(x.id));
    c.videos = c.videos.filter((v) => !gone.has(v.category_id));
  } else if (action === "saveVideo") {
    const row = cleanVideo(p);
    if (!c.categories.some((x) => x.id === row.category_id)) throw new Error("That category no longer exists.");
    upsert(c.videos, row);
  } else if (action === "deleteVideo") {
    c.videos = c.videos.filter((v) => v.id !== p);
  } else if (action === "reorder") {
    const rows = p.table === "categories" ? c.categories : c.videos;
    (p.ids as string[]).forEach((id, i) => {
      const row = rows.find((r) => r.id === id);
      if (row) row.sort_order = i;
    });
  } else if (action === "saveSettings") {
    c.settings = cleanSettings(p);
  } else {
    throw new Error("Unknown action");
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || !(await isAdmin())) return denied();
  try {
    const { action, payload } = await request.json();
    let before: string[] = [];
    const after = await updateContent((c) => {
      before = mediaUrls(c);
      apply(c, action, payload);
    });
    await removeOrphans(before, after);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 400 });
  }
}
