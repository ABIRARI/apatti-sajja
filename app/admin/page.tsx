"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { blankCategory, Categories, CategoryForm } from "@/components/admin/Categories";
import { SettingsForm } from "@/components/admin/SettingsForm";
import type { Run } from "@/components/admin/shared";
import { blankVideo, VideoForm, Videos } from "@/components/admin/Videos";
import { useContent } from "@/components/ContentProvider";
import { backend } from "@/lib/backend";
import { clock } from "@/lib/media";
import type { Content } from "@/lib/types";

const TABS = ["Dashboard", "Categories", "Videos", "Settings"] as const;

function Login({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await backend.signIn(String(form.get("email")), String(form.get("password")));
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <h1 className="text-2xl font-extrabold text-primary">Administrator sign in</h1>
        <input className="field" name="email" type="email" required placeholder="Email" aria-label="Email" autoComplete="username" />
        <input className="field" name="password" type="password" required placeholder="Password" aria-label="Password" autoComplete="current-password" />
        {error && <p className="font-semibold text-red-700" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <Link href="/" className="block text-center underline">मुख्यपृष्ठ</Link>
      </form>
    </main>
  );
}

function Dashboard({ content, run }: { content: Content; run: Run }) {
  const [adding, setAdding] = useState<"category" | "video" | null>(null);
  const { categories, videos } = content;
  const uploaded = videos.filter((v) => v.video_url.startsWith("/api/media/") || v.video_url.includes("/storage/v1/object/public/media/"));
  const stats = [
    ["Total categories", categories.length],
    ["Total videos", videos.length],
    ["Published videos", videos.filter((v) => v.published).length],
    ["Draft videos", videos.filter((v) => !v.published).length],
    ["Awaiting a video file", videos.filter((v) => !v.video_url).length],
    ["Uploaded video duration", clock(uploaded.reduce((sum, v) => sum + v.duration, 0), false)],
  ];
  return (
    <section className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="card p-4" data-stat={label}>
            <dt className="text-slate-600">{label}</dt>
            <dd className="text-3xl font-extrabold text-primary">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-3">
        <button className="btn btn-primary" onClick={() => setAdding("category")}>+ Add category</button>
        <button className="btn btn-primary" onClick={() => setAdding("video")}>+ Add video</button>
      </div>
      {adding === "category" && <CategoryForm initial={blankCategory(content)} content={content} run={run} onClose={() => setAdding(null)} />}
      {adding === "video" && <VideoForm initial={blankVideo(content, categories[0]?.id ?? "")} content={content} run={run} onClose={() => setAdding(null)} />}
    </section>
  );
}

export default function AdminPage() {
  const { reload } = useContent();
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [content, setContent] = useState<Content | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Dashboard");
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => setContent(await backend.getContent(true)), []);
  const check = useCallback(async () => {
    try {
      const who = await backend.currentAdmin();
      if (who) await refresh();
      setEmail(who);
    } catch (e) {
      setEmail(null);
      setMessage({ text: (e as Error).message, bad: true });
    }
  }, [refresh]);

  useEffect(() => {
    check();
  }, [check]);

  const run: Run = async (work, done) => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
      await refresh();
      reload();
      if (done) setMessage({ text: done });
      return true;
    } catch (e) {
      setMessage({ text: (e as Error).message, bad: true });
      // An expired session returns to the sign-in screen.
      if (!(await backend.currentAdmin().catch(() => "unknown"))) setEmail(null);
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (email === undefined) return <p className="p-10 text-center text-xl" role="status">Loading…</p>;
  if (!email || !content) return <Login onDone={check} />;

  return (
    <div className="pb-20">
      <header className="bg-primary text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <h1 className="flex-1 text-xl font-extrabold">Admin · व्यवस्थापन</h1>
          <span className="text-sm max-sm:hidden">{email}</span>
          <Link href="/" className="btn btn-light">View app</Link>
          <button className="btn btn-light" onClick={async () => { await backend.signOut(); setEmail(null); }}>Sign out</button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4">
          {TABS.map((t) => (
            <button key={t} onClick={() => { setTab(t); setMessage(null); }} aria-current={tab === t} className={`rounded-t-lg px-4 py-2 font-bold ${tab === t ? "bg-paper text-primary" : "text-white"}`}>
              {t}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl p-4">
        {tab === "Dashboard" && <Dashboard content={content} run={run} />}
        {tab === "Categories" && <Categories content={content} run={run} />}
        {tab === "Videos" && <Videos content={content} run={run} />}
        {tab === "Settings" && <SettingsForm content={content} run={run} />}
      </main>
      {(message || busy) && (
        <div role={message?.bad ? "alert" : "status"} className={`fixed inset-x-3 bottom-3 z-40 mx-auto max-w-lg rounded-xl px-4 py-3 text-center font-bold text-white shadow-xl ${message?.bad ? "bg-red-700" : "bg-slate-900"}`}>
          {message?.text ?? "Saving…"}
          {message && <button className="ml-4 underline" onClick={() => setMessage(null)}>OK</button>}
        </div>
      )}
    </div>
  );
}
