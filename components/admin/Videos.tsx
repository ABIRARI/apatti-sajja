"use client";

import { useState } from "react";
import { Player } from "@/components/Player";
import { backend } from "@/lib/backend";
import { inspectVideo } from "@/lib/capture";
import { clock, isSupportedExternal, parseSource, toVtt } from "@/lib/media";
import type { Content, Video } from "@/lib/types";
import { Field, ImageField, Modal, newId, SortableItem, SortableList, type Run } from "./shared";

export const blankVideo = (content: Content, category: string): Video => ({
  id: newId(),
  category_id: category || content.categories[0]?.id || "",
  title_mr: "",
  title_en: "",
  description: "",
  video_url: "",
  thumbnail_url: "",
  subtitle_url: "",
  duration: 0,
  sort_order: content.videos.filter((v) => v.category_id === category).length,
  published: false,
});

const isUpload = (url: string) => url.startsWith("/api/media/") || url.includes("/storage/v1/object/public/media/");

function categoryOptions(content: Content) {
  return content.categories
    .filter((c) => !c.parent_id)
    .flatMap((c) => [
      <option key={c.id} value={c.id}>{c.name_mr} / {c.name_en}</option>,
      ...content.categories.filter((s) => s.parent_id === c.id).map((s) => (
        <option key={s.id} value={s.id}>— {s.name_mr} / {s.name_en}</option>
      )),
    ]);
}

export function VideoForm({ initial, content, run, onClose }: { initial: Video; content: Content; run: Run; onClose: () => void }) {
  const [row, setRow] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [thumb, setThumb] = useState<Blob | null>(null);
  const [subtitle, setSubtitle] = useState<File | null>(null);
  const [link, setLink] = useState(initial.video_url && !isUpload(initial.video_url) ? initial.video_url : "");
  const [mode, setMode] = useState<"upload" | "link">(initial.video_url && !isUpload(initial.video_url) ? "link" : "upload");
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const set = (patch: Partial<Video>) => setRow((r) => ({ ...r, ...patch }));
  const isNew = !content.videos.some((v) => v.id === initial.id);

  async function chooseFile(f: File) {
    setFile(f);
    setNote("Reading video…");
    const url = URL.createObjectURL(f);
    try {
      const info = await inspectVideo(url);
      set({ duration: info.duration });
      if (info.thumbnail) setThumb(info.thumbnail);
      setNote(`Duration detected: ${clock(info.duration, false)}. Thumbnail generated.`);
    } catch (error) {
      setNote((error as Error).message);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function checkLink() {
    if (!link) return;
    if (!isSupportedExternal(link)) return setNote("Use a YouTube, Vimeo, or direct https .mp4 / .webm link.");
    const source = parseSource(link);
    if (source.kind === "youtube") {
      set({ thumbnail_url: row.thumbnail_url || `https://i.ytimg.com/vi/${source.id}/hqdefault.jpg` });
      setNote("YouTube link accepted. Enter the duration yourself.");
    } else if (source.kind === "vimeo") setNote("Vimeo link accepted. Enter the duration yourself and upload a thumbnail.");
    else {
      setNote("Reading video…");
      try {
        // Sites that allow cross-origin reading also give us a thumbnail; others only the duration.
        const info = await inspectVideo(link, true).catch(() => inspectVideo(link));
        set({ duration: info.duration });
        if (info.thumbnail) setThumb(info.thumbnail);
        setNote(`Duration detected: ${clock(info.duration, false)}.`);
      } catch (error) {
        setNote((error as Error).message);
      }
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "link" && link && !isSupportedExternal(link)) return setNote("Use a YouTube, Vimeo, or direct https .mp4 / .webm link.");
    const ok = await run(async () => {
      const next = { ...row };
      try {
        if (mode === "link") next.video_url = link.trim();
        else if (file) next.video_url = await backend.upload(file, file.name, "videos", (p) => setProgress(Math.round(p * 100)));
        if (thumb) next.thumbnail_url = await backend.upload(thumb, "thumbnail.jpg", "thumbnails");
        if (subtitle) {
          const vtt = new Blob([toVtt(await subtitle.text())], { type: "text/vtt" });
          next.subtitle_url = await backend.upload(vtt, "subtitle.vtt", "subtitles");
        }
        await backend.saveVideo(next);
      } finally {
        setProgress(null);
      }
    }, row.published ? "Video saved and published" : "Video saved as draft");
    if (ok) onClose();
  }

  return (
    <Modal title={isNew ? "Add video / नवीन व्हिडिओ" : "Edit video / व्हिडिओ बदला"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Category">
          <select className="field" name="category" value={row.category_id} onChange={(e) => set({ category_id: e.target.value, sort_order: content.videos.filter((v) => v.category_id === e.target.value).length })}>
            {categoryOptions(content)}
          </select>
        </Field>
        <Field label="Marathi title / मराठी शीर्षक">
          <input className="field" name="title_mr" required value={row.title_mr} onChange={(e) => set({ title_mr: e.target.value })} />
        </Field>
        <Field label="English title">
          <input className="field" name="title_en" value={row.title_en} onChange={(e) => set({ title_en: e.target.value })} />
        </Field>
        <Field label="Description (optional)">
          <textarea className="field" rows={3} value={row.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>

        <fieldset className="space-y-3 rounded-xl border p-3">
          <legend className="px-1 font-semibold">Video</legend>
          <div className="flex gap-4">
            {(["upload", "link"] as const).map((m) => (
              <label key={m} className="flex items-center gap-2">
                <input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} /> {m === "upload" ? "Upload file" : "External link"}
              </label>
            ))}
          </div>
          {mode === "upload" ? (
            <>
              <input type="file" name="video" accept="video/mp4,video/webm" aria-label="Video file" onChange={(e) => e.target.files?.[0] && chooseFile(e.target.files[0])} />
              {!file && isUpload(row.video_url) && <p className="text-sm text-green-800">A video is already uploaded. Choose a file only to replace it.</p>}
            </>
          ) : (
            <input className="field" type="url" aria-label="Video link" placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} onBlur={checkLink} />
          )}
          {note && <p className="text-sm text-slate-600" role="status">{note}</p>}
          {row.video_url && (
            <button type="button" className="text-red-700 underline" onClick={() => { set({ video_url: "", duration: 0 }); setLink(""); setFile(null); }}>
              Remove current video (shows “लवकरच उपलब्ध”)
            </button>
          )}
        </fieldset>

        <Field label="Duration (seconds)">
          <input className="field" type="number" min={0} value={row.duration || ""} onChange={(e) => set({ duration: Number(e.target.value) })} />
        </Field>
        <ImageField label="Thumbnail" url={row.thumbnail_url} file={thumb} onFile={setThumb} onClear={() => { setThumb(null); set({ thumbnail_url: "" }); }} />
        <Field label="Marathi subtitles (.vtt or .srt)">
          <input type="file" name="subtitle" accept=".vtt,.srt" onChange={(e) => setSubtitle(e.target.files?.[0] ?? null)} />
          {row.subtitle_url && !subtitle && (
            <span className="ml-2 text-sm">
              Subtitles attached. <button type="button" className="text-red-700 underline" onClick={() => set({ subtitle_url: "" })}>Remove</button>
            </span>
          )}
        </Field>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" name="published" className="size-5" checked={row.published} onChange={(e) => set({ published: e.target.checked })} /> Published
        </label>
        {progress !== null && (
          <div role="status">
            <progress className="h-4 w-full" max={100} value={progress} /> Uploading {progress}%
          </div>
        )}
        <button className="btn btn-primary w-full" disabled={progress !== null}>Save video</button>
      </form>
    </Modal>
  );
}

export function Videos({ content, run }: { content: Content; run: Run }) {
  const [category, setCategory] = useState(content.categories.some((c) => c.id === "fire") ? "fire" : (content.categories[0]?.id ?? ""));
  const [editing, setEditing] = useState<Video | null>(null);
  const [preview, setPreview] = useState<Video | null>(null);
  const videos = content.videos.filter((v) => v.category_id === category);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select className="field max-w-sm" aria-label="Show videos of" value={category} onChange={(e) => setCategory(e.target.value)}>
          {categoryOptions(content)}
        </select>
        <button className="btn btn-primary" disabled={!category} onClick={() => setEditing(blankVideo(content, category))}>+ Add video</button>
      </div>
      {videos.length === 0 && <p className="card p-6 text-center">No videos in this category yet.</p>}
      <SortableList ids={videos.map((v) => v.id)} onReorder={(ids) => run(() => backend.reorder("videos", ids), "Order saved")}>
        {videos.map((v, i) => (
          <SortableItem key={v.id} id={v.id} label={v.title_en || v.title_mr}>
            <span className="w-8 text-center font-extrabold">{i + 1}</span>
            {v.thumbnail_url ? <img src={v.thumbnail_url} alt="" className="h-12 w-20 rounded object-cover" /> : <span className="h-12 w-20 rounded bg-slate-100" />}
            <div className="min-w-48 flex-1">
              <p className="font-bold">{v.title_mr}</p>
              <p className="text-sm text-slate-500">
                {v.title_en} · {v.video_url ? (v.duration ? clock(v.duration, false) : "duration unknown") : "no video yet"}
              </p>
            </div>
            <button className={`rounded-full px-3 py-1 text-sm font-bold ${v.published ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`} onClick={() => run(() => backend.saveVideo({ ...v, published: !v.published }), v.published ? "Video unpublished" : "Video published")}>
              {v.published ? "Published" : "Draft"}
            </button>
            <button className="underline disabled:no-underline" disabled={!v.video_url} onClick={() => setPreview(v)}>Preview</button>
            <button className="underline" onClick={() => setEditing(v)}>Edit</button>
            <button className="text-red-700 underline" onClick={() => confirm(`Delete "${v.title_en || v.title_mr}"? This cannot be undone.`) && run(() => backend.deleteVideo(v.id), "Video deleted")}>
              Delete
            </button>
          </SortableItem>
        ))}
      </SortableList>
      {editing && <VideoForm initial={editing} content={content} run={run} onClose={() => setEditing(null)} />}
      {preview && (
        <Modal title={`Preview: ${preview.title_mr}`} onClose={() => setPreview(null)}>
          <Player video={preview} autoNextDefault={false} />
        </Modal>
      )}
    </section>
  );
}
