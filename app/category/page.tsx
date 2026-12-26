"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useContent } from "@/components/ContentProvider";
import { DownloadButton } from "@/components/DownloadButton";
import { CategoryCircle, Icon, Loading, TopBar } from "@/components/ui";
import { clock, toMr } from "@/lib/media";

function CategoryView() {
  const { content } = useContent();
  const id = useSearchParams().get("id");
  if (!content) return <Loading />;
  const category = content.categories.find((c) => c.id === id);
  if (!category)
    return (
      <>
        <TopBar backHref="/" title="विषय उपलब्ध नाही" />
      </>
    );
  const children = content.categories.filter((c) => c.parent_id === category.id);
  const videos = content.videos.filter((v) => v.category_id === category.id);

  return (
    <>
      <TopBar backHref={category.parent_id ? `/category?id=${encodeURIComponent(category.parent_id)}` : "/"} title={category.name_mr} image={category.image_url} />
      <main className="mx-auto max-w-[110rem] px-3 py-6 sm:px-6">
        {children.length > 0 && (
          <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {children.map((c) => (
              <CategoryCircle key={c.id} id={c.id} name={c.name_mr} image={c.image_url} color={c.color} size="medium" />
            ))}
          </div>
        )}
        {videos.length === 0 && children.length === 0 && (
          <div className="py-16 text-center">
            {category.image_url && <img src={category.image_url} alt="" className="mx-auto mb-6 size-40 rounded-full" />}
            <p className="text-3xl font-extrabold">लवकरच उपलब्ध</p>
          </div>
        )}
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {videos.map((video, i) => {
            const ready = Boolean(video.video_url);
            const card = (
              <>
                <div className="relative grid aspect-video place-items-center overflow-hidden" style={{ background: `${category.color}22` }}>
                  {video.thumbnail_url ? (
                    <img src={video.thumbnail_url} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
                  ) : (
                    category.image_url && <img src={category.image_url} alt="" className={`absolute top-[10%] h-4/5 aspect-square rounded-full ${ready ? "" : "opacity-50"}`} />
                  )}
                  <span className="absolute left-3 top-3 grid min-w-12 place-items-center rounded-full px-3 py-1 text-2xl font-extrabold text-white shadow" style={{ background: category.color }}>
                    {toMr(i + 1)}
                  </span>
                  {ready ? (
                    <span className="absolute grid size-20 place-items-center rounded-full border-4 border-white bg-accent text-white shadow-xl">
                      <Icon name="play" className="ml-1 size-10" />
                    </span>
                  ) : (
                    <span className="absolute bottom-3 rounded-full bg-slate-800 px-4 py-1 font-bold text-white">लवकरच उपलब्ध</span>
                  )}
                  {ready && video.duration > 0 && <span className="absolute bottom-3 right-3 rounded-lg bg-black/80 px-2 py-1 font-bold text-white">{clock(video.duration)}</span>}
                </div>
                <h2 className="p-4 text-xl font-bold leading-relaxed">{video.title_mr}</h2>
              </>
            );
            return (
              <li key={video.id} className="card flex flex-col overflow-hidden">
                {ready ? (
                  <Link href={`/watch?id=${encodeURIComponent(video.id)}`} className="block flex-1 active:bg-stone-100">{card}</Link>
                ) : (
                  <div className="flex-1 text-slate-600" aria-disabled="true">{card}</div>
                )}
                {ready && <DownloadButton video={video} className="mx-3 mb-3 text-base" />}
              </li>
            );
          })}
        </ol>
      </main>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <CategoryView />
    </Suspense>
  );
}
