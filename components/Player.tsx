"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { clock, parseSource, toMr, toVtt } from "@/lib/media";
import type { Video } from "@/lib/types";
import { Icon } from "./ui";

interface Props {
  video: Video;
  previousId?: string;
  nextId?: string;
  autoNextDefault: boolean;
}

const WAIT = 5;

export function Player({ video, previousId, nextId, autoNextDefault }: Props) {
  const router = useRouter();
  const source = parseSource(video.video_url);
  const stage = useRef<HTMLDivElement>(null);
  const element = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(video.duration);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [track, setTrack] = useState("");
  const [failed, setFailed] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [autoNext, setAutoNext] = useState(autoNextDefault);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("auto-next");
      if (saved) setAutoNext(saved === "1");
    } catch {}
  }, []);

  const go = useCallback((id: string) => router.replace(`/watch?id=${encodeURIComponent(id)}`), [router]);

  // A new video: reset and start immediately.
  useEffect(() => {
    setFailed(false);
    setCountdown(null);
    setTime(0);
    setDuration(video.duration);
    const v = element.current;
    if (v) v.play().catch(() => setPlaying(false));
  }, [video.id, video.video_url, video.duration]);

  // Subtitles are fetched and converted, so SRT works and no cross-origin video setup is needed.
  useEffect(() => {
    setTrack("");
    if (!video.subtitle_url) return;
    let url = "";
    let cancelled = false;
    fetch(video.subtitle_url)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((text) => {
        if (cancelled) return;
        url = URL.createObjectURL(new Blob([toVtt(text)], { type: "text/vtt" }));
        setTrack(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [video.subtitle_url]);

  useEffect(() => {
    const t = element.current?.textTracks[0];
    if (t) t.mode = captions ? "showing" : "hidden";
  }, [captions, track]);

  const ended = useCallback(() => {
    setPlaying(false);
    if (autoNext && nextId) setCountdown(WAIT);
  }, [autoNext, nextId]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      if (nextId) go(nextId);
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, nextId, go]);

  // YouTube and Vimeo report the end of playback through window messages.
  useEffect(() => {
    if (source.kind !== "youtube" && source.kind !== "vimeo") return;
    const listen = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      let data = event.data;
      try {
        if (typeof data === "string") data = JSON.parse(data);
      } catch {
        return;
      }
      if (data?.event === "ended" || data?.info?.playerState === 0 || (data?.event === "onStateChange" && data.info === 0)) ended();
      if (data?.event === "ready" && source.kind === "vimeo")
        frame.current?.contentWindow?.postMessage({ method: "addEventListener", value: "ended" }, "*");
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [source.kind, ended]);

  const toggle = useCallback(() => {
    const v = element.current;
    if (!v) return;
    setCountdown(null);
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  function fullscreen() {
    if (document.fullscreenElement) return void document.exitFullscreen();
    if (stage.current?.requestFullscreen) return void stage.current.requestFullscreen();
    // iPhone allows fullscreen only on the video element itself.
    (element.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();
  }

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const v = element.current;
      if (!v || (e.target as HTMLElement).closest("button, a, input")) return;
      if (e.key === " " || e.key === "MediaPlayPause") toggle();
      else if (e.key === "ArrowRight") v.currentTime += 10;
      else if (e.key === "ArrowLeft") v.currentTime -= 10;
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [toggle]);

  const embed =
    source.kind === "youtube"
      ? `https://www.youtube-nocookie.com/embed/${source.id}?autoplay=1&enablejsapi=1&rel=0&playsinline=1&cc_load_policy=1&cc_lang_pref=mr&hl=mr`
      : source.kind === "vimeo"
        ? `https://player.vimeo.com/video/${source.id}?autoplay=1&texttrack=mr`
        : "";

  const control = "btn bg-white/10 text-white";

  return (
    <div>
      <div ref={stage} className="stage overflow-hidden rounded-2xl bg-slate-950 text-white">
        <div className="screen relative aspect-video w-full bg-black">
          {source.kind === "file" && (
            <video
              key={video.id}
              ref={element}
              src={source.src}
              poster={video.thumbnail_url || undefined}
              className="absolute inset-0 size-full"
              autoPlay
              playsInline
              preload="auto"
              onClick={toggle}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={ended}
              onError={() => setFailed(true)}
              onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => {
                e.currentTarget.volume = volume;
                e.currentTarget.muted = muted;
                if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration);
              }}
              onVolumeChange={(e) => {
                setVolume(e.currentTarget.volume);
                setMuted(e.currentTarget.muted);
              }}
            >
              {track && <track key={track} kind="subtitles" srcLang="mr" label="मराठी" src={track} default={captions} />}
            </video>
          )}
          {embed && (
            <iframe
              key={video.id}
              ref={frame}
              src={embed}
              title={video.title_mr}
              className="absolute inset-0 size-full border-0"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              onLoad={() => source.kind === "youtube" && frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: video.id }), "*")}
            />
          )}
          {source.kind === "file" && !playing && !failed && countdown === null && (
            <button onClick={toggle} aria-label="सुरू करा" className="absolute left-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-accent">
              <Icon name="play" className="ml-1 size-12" />
            </button>
          )}
          {failed && (
            <div className="absolute inset-0 grid place-items-center bg-black/90 p-4 text-center" role="alert">
              <p className="text-2xl font-bold">व्हिडिओ सुरू होऊ शकला नाही.<br />इंटरनेट तपासून पुन्हा प्रयत्न करा.</p>
            </div>
          )}
          {countdown !== null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/85 text-center" role="status">
              <p className="text-2xl font-bold">पुढील व्हिडिओ {toMr(countdown)} सेकंदात</p>
              <div className="flex gap-3">
                <button className="btn bg-accent text-white" onClick={() => nextId && go(nextId)}>आता पाहा</button>
                <button className="btn bg-white text-slate-900" onClick={() => setCountdown(null)}>थांबवा</button>
              </div>
            </div>
          )}
        </div>

        {source.kind === "file" && (
          <div className="space-y-1 p-3">
            <div className="flex items-center gap-3">
              <span className="min-w-14 text-center font-bold">{clock(time)}</span>
              <input
                type="range"
                className="range flex-1"
                min={0}
                max={duration || 1}
                step="any"
                value={Math.min(time, duration || 1)}
                aria-label="व्हिडिओ प्रगती"
                onChange={(e) => {
                  const t = Number(e.target.value);
                  setTime(t);
                  setCountdown(null);
                  if (element.current) element.current.currentTime = t;
                }}
              />
              <span className="min-w-14 text-center font-bold">{clock(duration)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button className="btn min-w-36 bg-accent text-white" onClick={toggle}>
                <Icon name={playing ? "pause" : "play"} /> {playing ? "थांबवा" : "सुरू करा"}
              </button>
              <button className={control} onClick={() => element.current && (element.current.muted = !muted)} aria-label={muted ? "आवाज सुरू करा" : "आवाज बंद करा"}>
                <Icon name={muted ? "muted" : "volume"} />
              </button>
              <input
                type="range"
                className="range w-32 max-sm:hidden"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                aria-label="आवाज"
                onChange={(e) => {
                  if (!element.current) return;
                  element.current.volume = Number(e.target.value);
                  element.current.muted = false;
                }}
              />
              <span className="flex-1" />
              {video.subtitle_url && (
                <button className={`btn ${captions ? "bg-white text-slate-900" : "bg-white/10 text-white"}`} aria-pressed={captions} onClick={() => setCaptions(!captions)}>
                  उपशीर्षके
                </button>
              )}
              <button className={control} onClick={fullscreen}>
                <Icon name="full" /> पूर्ण स्क्रीन
              </button>
            </div>
          </div>
        )}
        {embed && (
          <div className="flex justify-end p-3">
            <button className={control} onClick={fullscreen}>
              <Icon name="full" /> पूर्ण स्क्रीन
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:flex sm:items-center sm:justify-between">
        <button className="btn btn-light min-h-16 sm:min-w-60" disabled={!previousId} onClick={() => previousId && go(previousId)}>
          <Icon name="prev" /> मागील व्हिडिओ
        </button>
        <label className="btn max-sm:order-last max-sm:col-span-2">
          <input
            type="checkbox"
            className="size-7 accent-[var(--accent)]"
            checked={autoNext}
            onChange={(e) => {
              setAutoNext(e.target.checked);
              setCountdown(null);
              try {
                localStorage.setItem("auto-next", e.target.checked ? "1" : "0");
              } catch {}
            }}
          />
          पुढचा व्हिडिओ आपोआप सुरू करा
        </label>
        <button className="btn btn-primary min-h-16 sm:min-w-60" disabled={!nextId} onClick={() => nextId && go(nextId)}>
          पुढील व्हिडिओ <Icon name="next" />
        </button>
      </div>
    </div>
  );
}
