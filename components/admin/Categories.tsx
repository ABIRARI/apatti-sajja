"use client";

import { useState } from "react";
import { backend } from "@/lib/backend";
import type { Category, Content } from "@/lib/types";
import { Field, ImageField, Modal, newId, SortableItem, SortableList, type Run } from "./shared";

export const blankCategory = (content: Content, parent: string | null = null): Category => ({
  id: newId(),
  parent_id: parent,
  name_mr: "",
  name_en: "",
  color: content.categories.find((c) => c.id === parent)?.color ?? "#1565c0",
  image_url: "",
  sort_order: content.categories.filter((c) => c.parent_id === parent).length,
  enabled: true,
});

export function CategoryForm({ initial, content, run, onClose }: { initial: Category; content: Content; run: Run; onClose: () => void }) {
  const [row, setRow] = useState(initial);
  const [image, setImage] = useState<File | null>(null);
  const set = (patch: Partial<Category>) => setRow((r) => ({ ...r, ...patch }));
  const isNew = !content.categories.some((c) => c.id === initial.id);
  const hasChildren = content.categories.some((c) => c.parent_id === row.id);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(async () => {
      const image_url = image ? await backend.upload(image, image.name, "images") : row.image_url;
      await backend.saveCategory({ ...row, image_url });
    }, "Category saved");
    if (ok) onClose();
  }

  return (
    <Modal title={isNew ? "Add category / नवीन विभाग" : "Edit category / विभाग बदला"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Marathi name / मराठी नाव">
          <input className="field" name="name_mr" required value={row.name_mr} onChange={(e) => set({ name_mr: e.target.value })} />
        </Field>
        <Field label="English name">
          <input className="field" name="name_en" value={row.name_en} onChange={(e) => set({ name_en: e.target.value })} />
        </Field>
        <Field label="Parent category" hint={hasChildren ? "This category has subcategories, so it stays a main category." : undefined}>
          <select className="field" value={row.parent_id ?? ""} disabled={hasChildren} onChange={(e) => set({ parent_id: e.target.value || null })}>
            <option value="">None (main category)</option>
            {content.categories.filter((c) => !c.parent_id && c.id !== row.id).map((c) => (
              <option key={c.id} value={c.id}>{c.name_mr} / {c.name_en}</option>
            ))}
          </select>
        </Field>
        <Field label="Colour">
          <input type="color" className="h-12 w-24" value={row.color} onChange={(e) => set({ color: e.target.value })} />
        </Field>
        <ImageField label="Circular illustration (square PNG, JPG or WebP)" url={row.image_url} file={image} onFile={setImage} />
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-5" checked={row.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Enabled (visible to the public)
        </label>
        <button className="btn btn-primary w-full">Save category</button>
      </form>
    </Modal>
  );
}

export function Categories({ content, run }: { content: Content; run: Run }) {
  const [editing, setEditing] = useState<Category | null>(null);
  const childrenOf = (id: string | null) => content.categories.filter((c) => c.parent_id === id);
  const reorder = (ids: string[]) => run(() => backend.reorder("categories", ids), "Order saved");

  function remove(c: Category) {
    const ids = [c.id, ...childrenOf(c.id).map((x) => x.id)];
    const videos = content.videos.filter((v) => ids.includes(v.category_id)).length;
    const subs = ids.length - 1;
    if (confirm(`Delete "${c.name_en || c.name_mr}" with ${subs} subcategories and ${videos} videos? This cannot be undone.`))
      run(() => backend.deleteCategory(c.id), "Category deleted");
  }

  const row = (c: Category) => (
    <>
      {c.image_url ? <img src={c.image_url} alt="" className="size-12 rounded-full object-cover" /> : <span className="size-12 rounded-full" style={{ background: c.color }} />}
      <div className="min-w-40 flex-1">
        <p className="font-bold">{c.name_mr}</p>
        <p className="text-sm text-slate-500">{c.name_en} · {content.videos.filter((v) => v.category_id === c.id).length} videos</p>
      </div>
      <button className={`rounded-full px-3 py-1 text-sm font-bold ${c.enabled ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-600"}`} onClick={() => run(() => backend.saveCategory({ ...c, enabled: !c.enabled }), c.enabled ? "Category disabled" : "Category enabled")}>
        {c.enabled ? "Enabled" : "Disabled"}
      </button>
      {!c.parent_id && <button className="underline" onClick={() => setEditing(blankCategory(content, c.id))}>+ Subcategory</button>}
      <button className="underline" onClick={() => setEditing(c)}>Edit</button>
      <button className="text-red-700 underline" onClick={() => remove(c)}>Delete</button>
    </>
  );

  const list = (parent: string | null) => (
    <SortableList ids={childrenOf(parent).map((c) => c.id)} onReorder={reorder}>
      {childrenOf(parent).map((c) => (
        <SortableItem
          key={c.id}
          id={c.id}
          label={c.name_en || c.name_mr}
          below={!parent && childrenOf(c.id).length > 0 ? <div className="ml-10 mt-2">{list(c.id)}</div> : null}
        >
          {row(c)}
        </SortableItem>
      ))}
    </SortableList>
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-slate-600">Drag ⠿ to reorder.</p>
        <button className="btn btn-primary" onClick={() => setEditing(blankCategory(content))}>+ Add category</button>
      </div>
      {list(null)}
      {editing && <CategoryForm initial={editing} content={content} run={run} onClose={() => setEditing(null)} />}
    </section>
  );
}
