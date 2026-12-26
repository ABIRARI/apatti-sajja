"use client";

import { useEffect, useState } from "react";
import { toMr, parseSource } from "@/lib/media";
import { isSaved, offlineSupported, removeOffline, saveOffline } from "@/lib/offline";
import type { Video } from "@/lib/types";
import { Icon } from "./ui";

export function DownloadButton({ video, className = "" }: { video: Video; className?: string }) {
  const [state, setState] = useState<"hidden" | "idle" | "saving" | "saved" | "failed">("hidden");
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    // YouTube and Vimeo do not allow offline copies.
    if (!offlineSupported() || parseSource(video.video_url).kind !== "file") return setState("hidden");
    isSaved(video.video_url).then((saved) => setState(saved ? "saved" : "idle"));
  }, [video.video_url]);

  if (state === "hidden") return null;

  async function toggle() {
    if (state === "saved") {
      await removeOffline(video);
      return setState("idle");
    }
    setPercent(0);
    setState("saving");
    try {
      await saveOffline(video, setPercent);
      setState("saved");
    } catch {
      setState("failed");
    }
  }

  return (
    <button onClick={toggle} disabled={state === "saving"} className={`btn ${state === "saved" ? "bg-green-700 text-white" : "btn-light"} ${className}`} aria-live="polite">
      <Icon name={state === "saved" ? "check" : "download"} />
      {state === "idle" && "इंटरनेटशिवाय पाहण्यासाठी जतन करा"}
      {state === "saving" && `जतन होत आहे ${toMr(percent)}%`}
      {state === "saved" && "जतन केले (काढण्यासाठी दाबा)"}
      {state === "failed" && "जतन झाले नाही. पुन्हा दाबा"}
    </button>
  );
}
