"use client";

import Link from "next/link";
import { useContent } from "./ContentProvider";

const paths = {
  home: "M3 11 12 3l9 8v10h-6v-6H9v6H3Z",
  back: "M11 4 3 12l8 8v-5h10V9H11Z",
  play: "M7 4v16l13-8Z",
  pause: "M6 4h4v16H6zm8 0h4v16h-4z",
  prev: "M5 5h3v14H5zm15 0v14L9 12Z",
  next: "M16 5h3v14h-3zM4 5l11 7-11 7Z",
  volume: "M3 9v6h4l6 5V4L7 9Zm13-2v10c4-2 4-8 0-10Z",
  muted: "M3 9v6h4l6 5V4L7 9Zm12.5 0 2.5 2.5L20.500 9 22 10.5 19.500 13l2.500 2.500L20.500 17 18 14.500 15.500 17 14 15.500 16.500 13 14 10.500Z",
  full: "M3 3h7v3H6v4H3Zm11 0h7v7h-3V6h-4ZM3 14h3v4h4v3H3Zm15 0h3v7h-7v-3h4Z",
  download: "M10 3h4v8h4l-6 7-6-7h4ZM4 19h16v3H4Z",
  check: "M9 16.200 4.800 12l-2 2L9 20.500 21.500 8l-2-2Z",
} as const;

export function Icon({ name, className = "size-6" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

export function TopBar({ backHref, title, image }: { backHref: string; title: string; image?: string }) {
  return (
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-[110rem] items-center gap-3 px-3 py-2 sm:px-6">
        <Link href={backHref} className="btn btn-light">
          <Icon name="back" /> <span className="max-sm:sr-only">मागे जा</span>
        </Link>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-3">
          {image && <img src={image} alt="" className="size-12 shrink-0 rounded-full max-sm:hidden" />}
          <h1 className="text-center text-xl font-extrabold leading-snug text-primary sm:text-2xl">{title}</h1>
        </div>
        <Link href="/" className="btn btn-primary">
          <Icon name="home" /> <span className="max-sm:sr-only">मुख्यपृष्ठ</span>
        </Link>
      </div>
    </header>
  );
}

/** Shows loading and error states until content is available. */
export function Loading() {
  const { error, reload } = useContent();
  return (
    <div className="grid min-h-[60dvh] place-items-center p-6 text-center" role="status">
      {error ? (
        <div className="space-y-4">
          <p className="text-2xl font-bold">माहिती उघडता आली नाही.</p>
          <p>इंटरनेट तपासा आणि पुन्हा प्रयत्न करा.</p>
          <button className="btn btn-primary" onClick={reload}>पुन्हा प्रयत्न करा</button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="mx-auto size-16 animate-spin rounded-full border-8 border-stone-200 border-t-primary" />
          <p className="text-xl font-semibold">थोडे थांबा…</p>
        </div>
      )}
    </div>
  );
}

export function CategoryCircle({ id, name, image, color, size }: { id: string; name: string; image: string; color: string; size: "large" | "medium" | "compact" }) {
  const width = { large: "max-w-56", medium: "max-w-44", compact: "max-w-32" }[size];
  return (
    <Link href={`/category?id=${encodeURIComponent(id)}`} className="group flex flex-col items-center gap-3 rounded-3xl p-2 text-center">
      <span className={`block aspect-square w-full ${width} rounded-full shadow-lg transition-transform group-hover:-translate-y-1 group-active:scale-95`}>
        {image ? (
          <img src={image} alt="" className="size-full rounded-full object-cover" style={image.startsWith("/illustrations/") ? undefined : { border: `0.4rem solid ${color}` }} />
        ) : (
          <span className="grid size-full place-items-center rounded-full text-5xl font-extrabold text-white" style={{ background: color }}>{name.slice(0, 1)}</span>
        )}
      </span>
      <span className="text-lg font-extrabold leading-snug sm:text-xl" style={{ color }}>{name}</span>
    </Link>
  );
}
