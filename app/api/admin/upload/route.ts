import { randomUUID } from "node:crypto";
import { createWriteStream, promises as fs } from "node:fs";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { isAdmin, sameOrigin } from "@/lib/server/auth";
import { UPLOAD_DIR } from "@/lib/server/store";

export const dynamic = "force-dynamic";

const starts = (head: Buffer, at: number, s: string) => head.subarray(at, at + s.length).toString("latin1") === s;

const RULES: Record<string, { ext: string[]; maxMb: number; valid: (head: Buffer) => boolean }> = {
  videos: {
    ext: ["mp4", "webm"],
    maxMb: Number(process.env.MAX_VIDEO_MB) || 1024,
    valid: (h) => starts(h, 4, "ftyp") || h.subarray(0, 4).toString("hex") === "1a45dfa3",
  },
  thumbnails: { ext: ["jpg", "jpeg", "png", "webp"], maxMb: 10, valid: isImage },
  images: { ext: ["jpg", "jpeg", "png", "webp"], maxMb: 10, valid: isImage },
  subtitles: { ext: ["vtt"], maxMb: 2, valid: (h) => h.toString("utf8").replace(/^\uFEFF/, "").startsWith("WEBVTT") },
};

function isImage(h: Buffer) {
  return h.subarray(0, 3).toString("hex") === "ffd8ff" || starts(h, 1, "PNG") || starts(h, 8, "WEBP");
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || !(await isAdmin())) return Response.json({ error: "Please sign in as administrator." }, { status: 401 });
  const url = new URL(request.url);
  const ext = url.searchParams.get("ext") ?? "";
  const rule = RULES[url.searchParams.get("folder") ?? ""];
  if (!rule || !rule.ext.includes(ext) || !request.body) return Response.json({ error: "This file type is not supported." }, { status: 400 });

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${randomUUID()}.${ext}`;
  const target = path.join(/* turbopackIgnore: true */ UPLOAD_DIR, name);
  let size = 0;
  let head = Buffer.alloc(0);
  const guard = new Transform({
    transform(chunk: Buffer, _enc, done) {
      size += chunk.length;
      if (head.length < 16) head = Buffer.concat([head, chunk.subarray(0, 16)]);
      done(size > rule.maxMb * 1024 * 1024 ? new Error(`File is larger than ${rule.maxMb} MB.`) : null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(request.body as Parameters<typeof Readable.fromWeb>[0]), guard, createWriteStream(target));
    if (!rule.valid(head)) throw new Error("The file content does not match its type.");
  } catch (error) {
    await fs.rm(target, { force: true });
    return Response.json({ error: (error as Error).message }, { status: 400 });
  }
  return Response.json({ url: `/api/media/${name}` });
}
