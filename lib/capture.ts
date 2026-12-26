/** Reads the duration of a video and grabs one frame as a JPEG thumbnail, in the browser. */
export function inspectVideo(src: string, crossOrigin = false): Promise<{ duration: number; thumbnail: Blob | null }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.preload = "auto";
    if (crossOrigin) video.crossOrigin = "anonymous";
    const timer = setTimeout(() => finish(null), 15_000);
    let duration = 0;
    function finish(thumbnail: Blob | null) {
      clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      if (duration) resolve({ duration, thumbnail });
      else reject(new Error("This video could not be read. Use an MP4 file with H.264 video."));
    }
    video.onloadedmetadata = () => {
      duration = Number.isFinite(video.duration) ? Math.round(video.duration) || 1 : 0;
      video.currentTime = Math.min(video.duration * 0.15, 10);
    };
    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 360;
      const g = canvas.getContext("2d")!;
      const scale = Math.min(640 / video.videoWidth, 360 / video.videoHeight);
      const w = video.videoWidth * scale;
      const h = video.videoHeight * scale;
      try {
        g.fillRect(0, 0, 640, 360);
        g.drawImage(video, (640 - w) / 2, (360 - h) / 2, w, h);
        canvas.toBlob((blob) => finish(blob), "image/jpeg", 0.85);
      } catch {
        finish(null);
      }
    };
    video.onerror = () => finish(null);
    video.src = src;
  });
}
