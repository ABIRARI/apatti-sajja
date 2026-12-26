"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useContent } from "@/components/ContentProvider";
import { CategoryCircle, Loading } from "@/components/ui";

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
}

export default function Home() {
  const { content } = useContent();
  const [install, setInstall] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const capture = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", capture);
    return () => window.removeEventListener("beforeinstallprompt", capture);
  }, []);

  if (!content) return <Loading />;
  const { settings: s, categories } = content;
  const grid = {
    large: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6",
    medium: "grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7",
    compact: "grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 xl:grid-cols-9",
  }[s.home_circle_size];

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-4 border-accent bg-primary text-white">
        <div className="mx-auto flex max-w-[110rem] items-center justify-center gap-4 px-4 py-5">
          {s.logo_primary && <img src={s.logo_primary} alt="" className="h-16 max-w-24 rounded-lg bg-white object-contain p-1" />}
          <div className="text-center">
            <h1 className="text-3xl font-extrabold leading-snug sm:text-4xl">{s.app_name}</h1>
            {s.home_show_tagline && <p className="text-base font-semibold text-white/90 sm:text-xl">{s.tagline}</p>}
          </div>
          {s.logo_secondary && <img src={s.logo_secondary} alt="" className="h-16 max-w-24 rounded-lg bg-white object-contain p-1" />}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[110rem] flex-1 px-3 py-6 sm:px-6">
        {categories.length === 0 && <p className="py-20 text-center text-2xl font-bold">लवकरच उपलब्ध</p>}
        <div className={`grid gap-x-3 gap-y-6 ${grid}`}>
          {categories.filter((c) => !c.parent_id).map((c) => (
            <CategoryCircle key={c.id} id={c.id} name={c.name_mr} image={c.image_url} color={c.color} size={s.home_circle_size} />
          ))}
        </div>
      </main>

      <footer className="border-t border-stone-200 bg-white px-4 py-4">
        {s.home_show_contacts && s.contacts.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {s.contacts.map((c, i) => (
              <a key={i} href={`tel:${c.number.replace(/\s/g, "")}`} className="btn border-2 border-red-200 bg-red-50 text-red-800">
                <span className="text-base font-semibold">{c.label}</span>
                <span className="text-2xl font-extrabold">{c.number}</span>
              </a>
            ))}
          </div>
        )}
        <div className="mt-3 flex items-center justify-center gap-4">
          {install && (
            <button className="btn btn-light" onClick={() => install.prompt().then(() => setInstall(null))}>ॲप इन्स्टॉल करा</button>
          )}
          <Link href="/admin" className="rounded px-3 py-2 text-sm text-slate-500 underline">Admin</Link>
        </div>
      </footer>
    </div>
  );
}
