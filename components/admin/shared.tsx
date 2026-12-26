"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useState } from "react";

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Wraps every admin change: shows progress, reports the outcome and reloads the data. */
export type Run = (work: () => Promise<void>, done?: string) => Promise<boolean>;

export function SortableList({ ids, onReorder, children }: { ids: string[]; onReorder: (ids: string[]) => void; children: React.ReactNode }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function end({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2">{children}</ul>
      </SortableContext>
    </DndContext>
  );
}

export function SortableItem({ id, label, children, below }: { id: string; label: string; children: React.ReactNode; below?: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={`card p-2 ${isDragging ? "relative z-20 shadow-xl" : ""}`}>
      <div className="flex flex-wrap items-center gap-3">
        <button ref={setActivatorNodeRef} {...attributes} {...listeners} className="touch-none rounded-lg px-3 py-2 text-2xl text-slate-400 hover:bg-slate-100" aria-label={`Drag to reorder ${label}`}>
          ⠿
        </button>
        {children}
      </div>
      {below}
    </li>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-slate-900/60 p-3" role="dialog" aria-modal="true" aria-label={title}>
      <div className="card mx-auto my-4 max-w-2xl p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <button className="btn btn-light" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-slate-500">{hint}</span>}
    </label>
  );
}

/** Image picker with a preview. The file is uploaded only when the form is saved. */
export function ImageField({ label, url, file, onFile, onClear }: { label: string; url: string; file: Blob | null; onFile: (f: File) => void; onClear?: () => void }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) return setPreview("");
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  const shown = preview || url;
  return (
    <div>
      <span className="mb-1 block font-semibold">{label}</span>
      <div className="flex items-center gap-3">
        {shown ? <img src={shown} alt="" className="h-20 w-28 rounded-lg border object-contain" /> : <span className="grid h-20 w-28 place-items-center rounded-lg border text-sm text-slate-400">None</span>}
        <input type="file" accept="image/png,image/jpeg,image/webp" aria-label={label} className="min-w-0 flex-1" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        {onClear && shown && <button type="button" className="text-red-700 underline" onClick={onClear}>Remove</button>}
      </div>
    </div>
  );
}
