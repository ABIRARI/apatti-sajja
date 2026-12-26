import type { Video } from "./types";

export const OFFLINE_CACHE = "offline-videos";

export const offlineSupported = () => typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator;

export async function isSaved(url: string) {
  if (!offlineSupported()) return false;
  return Boolean(await (await caches.open(OFFLINE_CACHE)).match(url));
}

export async function saveOffline(video: Video, onProgress: (percent: number) => void) {
  const cache = await caches.open(OFFLINE_CACHE);
  await navigator.storage?.persist?.().catch(() => false);
  const res = await fetch(video.video_url);
  if (!res.ok || !res.body) throw new Error("download failed");
  const total = Number(res.headers.get("content-length")) || 0;
  let done = 0;
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      done += chunk.byteLength;
      if (total) onProgress(Math.min(99, Math.round((done / total) * 100)));
      controller.enqueue(chunk);
    },
  });
  try {
    await cache.put(
      video.video_url,
      new Response(res.body.pipeThrough(counter), { headers: { "content-type": res.headers.get("content-type") || "video/mp4" } }),
    );
  } catch (error) {
    await cache.delete(video.video_url);
    throw error;
  }
  for (const extra of [video.thumbnail_url, video.subtitle_url]) if (extra) await cache.add(extra).catch(() => {});
}

export async function removeOffline(video: Video) {
  const cache = await caches.open(OFFLINE_CACHE);
  await Promise.all([video.video_url, video.thumbnail_url, video.subtitle_url].filter(Boolean).map((u) => cache.delete(u)));
}
