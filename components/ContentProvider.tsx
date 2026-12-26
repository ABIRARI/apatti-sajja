"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { backend } from "@/lib/backend";
import type { Content } from "@/lib/types";

interface State {
  content: Content | null;
  error: boolean;
  reload: () => void;
}

const Context = createContext<State>({ content: null, error: false, reload: () => {} });
export const useContent = () => useContext(Context);

const CACHE_KEY = "public-content-v1";

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<Content | null>(null);
  const [error, setError] = useState(false);
  const pathname = usePathname();

  const reload = useCallback(async () => {
    try {
      const fresh = await backend.getContent();
      setContent(fresh);
      setError(false);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
      } catch {}
    } catch {
      // Offline: keep showing the last copy that was loaded.
      try {
        const saved = localStorage.getItem(CACHE_KEY);
        if (saved) return setContent(JSON.parse(saved));
      } catch {}
      setError(true);
    }
  }, []);

  // Refresh on every page change, when the screen becomes visible, and periodically for kiosk panels.
  useEffect(() => {
    reload();
  }, [reload, pathname]);

  useEffect(() => {
    const refresh = () => document.visibilityState === "visible" && reload();
    const timer = setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker.register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`).catch(() => {});
  }, []);

  useEffect(() => {
    if (!content) return;
    const s = content.settings;
    const root = document.documentElement.style;
    root.setProperty("--primary", s.color_primary);
    root.setProperty("--accent", s.color_accent);
    root.setProperty("--paper", s.color_background);
    document.title = s.app_name;
  }, [content, pathname]);

  return <Context.Provider value={{ content, error, reload }}>{children}</Context.Provider>;
}
