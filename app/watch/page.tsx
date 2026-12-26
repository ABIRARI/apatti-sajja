"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useContent } from "@/components/ContentProvider";
import { DownloadButton } from "@/components/DownloadButton";
import { Player } from "@/components/Player";
import { Loading, TopBar } from "@/components/ui";
import { toMr } from "@/lib/media";

function Watch() {
  const { content } = useContent();
  const id = useSearchParams().get("id");
  if (!content) return <Loading />;
  const video = content.videos.find((v) => v.id === id);
  const category = video && content.categories.find((c) => c.id === video.category_id);
  if (!video || !category || !video.video_url)
    return (
      <>
        <TopBar backHref={category ? `/category?id=${encodeURIComponent(category.id)}` : "/"} title="लवकरच उपलब्ध" />
      </>
    );

  const all = content.videos.filter((v) => v.category_id === category.id);
  const at = all.findIndex((v) => v.id === video.id);
  const previous = all.slice(0, at).reverse().find((v) => v.video_url);
  const next = all.slice(at + 1).find((v) => v.video_url);

  return (
    <>
      <TopBar backHref={`/category?id=${encodeURIComponent(category.id)}`} title={category.name_mr} image={category.image_url} />
      {/* Width is capped by screen height so the whole player and its buttons stay visible on panels. */}
      <main className="mx-auto w-full max-w-[max(40rem,calc((100dvh-23rem)*16/9))] px-3 py-4">
        <h2 className="mb-3 text-center text-2xl font-extrabold leading-relaxed">
          <span style={{ color: category.color }}>{toMr(at + 1)}.</span> {video.title_mr}
        </h2>
        <Player video={video} previousId={previous?.id} nextId={next?.id} autoNextDefault={content.settings.autoplay_next} />
        {video.description && <p className="card mt-4 p-4 leading-relaxed">{video.description}</p>}
        <div className="mt-4 text-center">
          <DownloadButton video={video} />
        </div>
      </main>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Watch />
    </Suspense>
  );
}
