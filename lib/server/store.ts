import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { seedContent } from "../seed";
import { mediaUrls } from "../media";
import type { Content } from "../types";

export const DATA_DIR = path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR || "data");
export const UPLOAD_DIR = path.join(/* turbopackIgnore: true */ DATA_DIR, "uploads");
const FILE = path.join(/* turbopackIgnore: true */ DATA_DIR, "content.json");

export async function readContent(): Promise<Content> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return seedContent();
  }
}

// One write at a time, so two quick saves cannot overwrite each other.
let queue: Promise<unknown> = Promise.resolve();

export function updateContent(mutate: (content: Content) => void): Promise<Content> {
  const run = queue.then(async () => {
    const content = await readContent();
    mutate(content);
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(content, null, 2));
    await fs.rename(tmp, FILE);
    return content;
  });
  queue = run.catch(() => {});
  return run;
}

/** Removes uploaded files that no record points to any more. */
export async function removeOrphans(before: string[], content: Content) {
  const used = new Set(mediaUrls(content));
  for (const url of before) {
    if (used.has(url) || !url.startsWith("/api/media/")) continue;
    await fs.rm(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, path.basename(url)), { force: true });
  }
}
