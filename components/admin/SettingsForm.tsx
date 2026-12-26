"use client";

import { useState } from "react";
import { backend } from "@/lib/backend";
import type { Content, Settings } from "@/lib/types";
import { Field, ImageField, type Run } from "./shared";

export function SettingsForm({ content, run }: { content: Content; run: Run }) {
  const [s, setS] = useState<Settings>(content.settings);
  const [primary, setPrimary] = useState<File | null>(null);
  const [secondary, setSecondary] = useState<File | null>(null);
  const set = (patch: Partial<Settings>) => setS((old) => ({ ...old, ...patch }));
  const contact = (i: number, patch: Partial<Settings["contacts"][number]>) => set({ contacts: s.contacts.map((c, n) => (n === i ? { ...c, ...patch } : c)) });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await run(async () => {
      const next = { ...s };
      if (primary) next.logo_primary = await backend.upload(primary, primary.name, "images");
      if (secondary) next.logo_secondary = await backend.upload(secondary, secondary.name, "images");
      await backend.saveSettings(next);
      setS(next);
      setPrimary(null);
      setSecondary(null);
    }, "Settings saved");
  }

  const toggle = (key: "autoplay_next" | "home_show_tagline" | "home_show_contacts", label: string) => (
    <label className="flex items-center gap-2">
      <input type="checkbox" className="size-5" checked={s[key]} onChange={(e) => set({ [key]: e.target.checked })} /> {label}
    </label>
  );

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="card space-y-4 p-4">
        <h2 className="text-lg font-extrabold">Branding</h2>
        <Field label="Application name">
          <input className="field" name="app_name" required value={s.app_name} onChange={(e) => set({ app_name: e.target.value })} />
        </Field>
        <Field label="Tagline">
          <input className="field" name="tagline" value={s.tagline} onChange={(e) => set({ tagline: e.target.value })} />
        </Field>
        <ImageField label="Primary logo" url={s.logo_primary} file={primary} onFile={setPrimary} onClear={() => { setPrimary(null); set({ logo_primary: "" }); }} />
        <ImageField label="Secondary logo" url={s.logo_secondary} file={secondary} onFile={setSecondary} onClear={() => { setSecondary(null); set({ logo_secondary: "" }); }} />
        <div className="flex flex-wrap gap-6">
          {([["color_primary", "Primary colour"], ["color_accent", "Accent colour"], ["color_background", "Background"]] as const).map(([key, label]) => (
            <Field key={key} label={label}>
              <input type="color" className="h-12 w-24" value={s[key]} onChange={(e) => set({ [key]: e.target.value })} />
            </Field>
          ))}
        </div>
      </div>

      <div className="card space-y-3 p-4">
        <h2 className="text-lg font-extrabold">Emergency contacts</h2>
        {s.contacts.map((c, i) => (
          <div key={i} className="flex gap-2">
            <input className="field" aria-label="Contact label" placeholder="Label (Marathi)" value={c.label} onChange={(e) => contact(i, { label: e.target.value })} />
            <input className="field max-w-40" aria-label="Contact number" placeholder="Number" inputMode="tel" value={c.number} onChange={(e) => contact(i, { number: e.target.value })} />
            <button type="button" className="text-red-700 underline" onClick={() => set({ contacts: s.contacts.filter((_, n) => n !== i) })}>Remove</button>
          </div>
        ))}
        <button type="button" className="btn btn-light" disabled={s.contacts.length >= 8} onClick={() => set({ contacts: [...s.contacts, { label: "", number: "" }] })}>+ Add contact</button>
      </div>

      <div className="card space-y-3 p-4">
        <h2 className="text-lg font-extrabold">Playback and homepage</h2>
        {toggle("autoplay_next", "Play the next video automatically (default for visitors)")}
        <Field label="Homepage circle size">
          <select className="field max-w-xs" value={s.home_circle_size} onChange={(e) => set({ home_circle_size: e.target.value as Settings["home_circle_size"] })}>
            <option value="large">Large</option>
            <option value="medium">Medium</option>
            <option value="compact">Compact (more per row)</option>
          </select>
        </Field>
        {toggle("home_show_tagline", "Show tagline on homepage")}
        {toggle("home_show_contacts", "Show emergency contacts on homepage")}
      </div>

      <button className="btn btn-primary w-full">Save settings</button>
    </form>
  );
}
