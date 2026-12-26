// Static build in out/ for Capacitor. Needs Supabase, because a packaged app has no server of its own.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY first.");
  process.exit(1);
}

const { settings: s } = JSON.parse(readFileSync("lib/seed.json"));
writeFileSync(
  "public/manifest.webmanifest",
  JSON.stringify({
    name: s.app_name, short_name: s.app_name, lang: "mr", start_url: "/", display: "standalone",
    background_color: s.color_background, theme_color: s.color_primary,
    icons: [192, 512].map((n) => ({ src: `/icons/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  }),
);

// Server routes cannot be exported, so they are set aside during this build.
renameSync("app/api", ".api-routes");
try {
  if (existsSync(".next")) rmSync(".next", { recursive: true });
  const result = spawnSync("npx", ["next", "build"], { stdio: "inherit", env: { ...process.env, STATIC_EXPORT: "1" }, shell: process.platform === "win32" });
  process.exitCode = result.status ?? 1;
} finally {
  renameSync(".api-routes", "app/api");
  rmSync("public/manifest.webmanifest");
}
